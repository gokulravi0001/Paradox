import dotenv from "dotenv";
dotenv.config();

import { createBotClient } from "./client";
import { onReady } from "./events/ready";
import { onMessageCreate } from "./events/messageCreate";
import { onMessageReactionAdd } from "./events/messageReactionAdd";
import { onMessageReactionRemove } from "./events/messageReactionRemove";
import { onInteractionCreate } from "./events/interactionCreate";
import { onGuildMemberAdd } from "./events/guildMemberAdd";
import { onGuildMemberRemove } from "./events/guildMemberRemove";
import { SLASH_COMMANDS_DATA } from "./commands";
import { prisma } from "@/lib/prisma";
export { SLASH_COMMANDS_DATA } from "./commands";

export const botRuntimeStatus = {
  discordConnected: false,
  botTag: null as string | null,
  guildCount: 0,
  lastError: null as string | null,
  debugTail: [] as string[],
};

function pushDebug(msg: string) {
  if (msg.startsWith("Provided token:")) return;
  const safe = msg.replace(/Bot\s+[A-Za-z0-9._-]+/g, "Bot [REDACTED]");
  botRuntimeStatus.debugTail.push(`[${new Date().toISOString()}] ${safe}`);
  if (botRuntimeStatus.debugTail.length > 12) {
    botRuntimeStatus.debugTail.shift();
  }
}

let processGuardsRegistered = false;
function registerProcessGuards() {
  if (processGuardsRegistered) return;
  processGuardsRegistered = true;

  process.on("unhandledRejection", (reason: any) => {
    const msg = reason?.message || String(reason);
    botRuntimeStatus.lastError = `UnhandledRejection: ${msg.slice(0, 200)}`;
    console.error("[Bot:Process] Unhandled Rejection:", reason);
  });

  process.on("uncaughtException", (err: Error) => {
    botRuntimeStatus.lastError = `UncaughtException: ${err.message.slice(0, 200)}`;
    console.error("[Bot:Process] Uncaught Exception:", err);
  });
}

export async function startBot() {
  registerProcessGuards();
  const rawToken = process.env.DISCORD_BOT_TOKEN || "";
  const token = rawToken.trim().replace(/^["']|["']$/g, "");

  if (!token || token === "your_discord_bot_token_here" || token.startsWith("dummy_")) {
    botRuntimeStatus.lastError = "DISCORD_BOT_TOKEN is missing or is a placeholder.";
    console.warn("\n=======================================================");
    console.warn("⚠️  [Bot] DISCORD_BOT_TOKEN is not configured or is a placeholder.");
    console.warn("⚠️  The Discord Bot client cannot connect to the gateway.");
    console.warn("⚠️  Please set a valid bot token in your .env file to enable live Discord events.");
    console.warn("=======================================================\n");
    return null;
  }

  // Pre-check Discord REST API & Gateway availability (catches 401 invalid token or 429 Render IP rate-limits)
  try {
    pushDebug(`Checking Discord REST /gateway/bot (token length=${token.length})...`);
    const gwRes = await fetch("https://discord.com/api/v10/gateway/bot", {
      headers: { Authorization: `Bot ${token}` },
    });
    const gwText = await gwRes.text();
    pushDebug(`Discord /gateway/bot -> HTTP ${gwRes.status}: ${gwText.slice(0, 180)}`);
    console.log(`[Bot] Discord /gateway/bot -> HTTP ${gwRes.status}`);
    if (!gwRes.ok) {
      botRuntimeStatus.lastError = `Discord /gateway/bot HTTP ${gwRes.status}: ${gwText.slice(0, 180)}`;
    }
  } catch (preErr: any) {
    pushDebug(`Discord /gateway/bot fetch error: ${preErr?.message}`);
    botRuntimeStatus.lastError = `Discord /gateway/bot fetch error: ${preErr?.message}`;
  }

  const client = createBotClient();

  client.on("debug", (info) => {
    pushDebug(info);
  });

  // Register Event Listeners
  client.once("ready", () => {
    botRuntimeStatus.discordConnected = true;
    botRuntimeStatus.botTag = client.user?.tag || null;
    botRuntimeStatus.guildCount = client.guilds.cache.size;
    botRuntimeStatus.lastError = null;
    pushDebug(`READY as ${client.user?.tag}`);
    onReady(client);
  });
  client.on("messageCreate", onMessageCreate);
  client.on("messageReactionAdd", onMessageReactionAdd);
  client.on("messageReactionRemove", onMessageReactionRemove);
  client.on("interactionCreate", onInteractionCreate);
  client.on("guildMemberAdd", onGuildMemberAdd);
  client.on("guildMemberRemove", onGuildMemberRemove);
  client.on("guildCreate", async (guild) => {
    try {
      await guild.commands.set(SLASH_COMMANDS_DATA);
      await prisma.guildConfig.upsert({
        where: { id: guild.id },
        update: { name: guild.name, icon: guild.icon, botJoined: true },
        create: { id: guild.id, name: guild.name, icon: guild.icon, botJoined: true },
      });
      console.log(`[Bot] ⚡ Synced slash commands & DB for new guild: "${guild.name}"`);
    } catch (err: any) {
      console.warn(`[Bot] guildCreate sync warning for "${guild.name}":`, err?.message);
    }
  });

  // Error and Reconnect handling
  client.on("error", (error) => {
    botRuntimeStatus.lastError = `ClientError: ${error.message}`;
    console.error("[Bot] Discord client error encountered:", error.message);
  });

  client.on("warn", (warning) => {
    console.warn("[Bot] Discord client warning:", warning);
  });

  client.on("shardDisconnect", (event, shardId) => {
    botRuntimeStatus.discordConnected = false;
    console.warn(`[Bot] Shard ${shardId} disconnected with code ${event.code}. Discord.js will attempt reconnection...`);
  });

  client.on("shardReconnecting", (shardId) => {
    botRuntimeStatus.discordConnected = false;
    console.log(`[Bot] Shard ${shardId} reconnecting to Discord Gateway...`);
  });

  client.on("shardResume", (shardId, replayedEvents) => {
    botRuntimeStatus.discordConnected = true;
    botRuntimeStatus.lastError = null;
    console.log(`[Bot] Shard ${shardId} resumed connection. Replayed ${replayedEvents} events.`);
  });

  client.on("guildDelete", () => {
    botRuntimeStatus.guildCount = client.guilds.cache.size;
  });

  try {
    await client.login(token);
    return client;
  } catch (error: any) {
    botRuntimeStatus.discordConnected = false;
    botRuntimeStatus.lastError = error?.message || "Failed to log in to Discord";
    console.error("[Bot] Failed to log in with provided DISCORD_BOT_TOKEN:", error);
    // Auto-retry login in 30 seconds on transient network or rate-limit errors
    setTimeout(() => {
      console.log("[Bot] Retrying Discord login...");
      void startBot();
    }, 30_000);
    return null;
  }
}

// When executed directly via `npm run bot` or `tsx src/bot/index.ts`
if (require.main === module) {
  startBot().catch((err) => {
    console.error("[Bot] Fatal startup error:", err);
    process.exit(1);
  });
}
