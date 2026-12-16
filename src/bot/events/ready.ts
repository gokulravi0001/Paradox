import { Client, ActivityType } from "discord.js";
import { prisma } from "@/lib/prisma";
import { SLASH_COMMANDS_DATA } from "../commands";
import { ensureDatabaseSchema } from "../services/ensureDb";
import { getGreetingConfigFast } from "../services/memberGreeting";

export async function onReady(client: Client) {
  if (!client.user) return;
  console.log(`[Bot] Successfully connected to Discord Gateway as ${client.user.tag} (ID: ${client.user.id})`);

  client.user.setActivity("Managing servers & video embeds", { type: ActivityType.Custom });

  // 0. Pre-warm welcome/goodbye/prefix cache for all cached guilds immediately (0ms!)
  for (const [gId] of client.guilds.cache) {
    void getGreetingConfigFast(gId);
  }

  // 1. Deduplicate Global Commands & Register Per-Guild Commands for Instant Availability
  try {
    if (client.application) {
      // Clear global commands so Discord never shows duplicate slash commands alongside guild commands
      await client.application.commands.set([]);
      console.log(`[Bot] Cleared global commands to prevent duplicate slash commands.`);

      // Push directly to all connected guilds so commands appear in 0 seconds without 1-hour global cache delay!
      const connectedGuilds = await client.guilds.fetch().catch(() => null);
      if (connectedGuilds) {
        for (const [gId, oauthGuild] of connectedGuilds) {
          try {
            const guildObj = await oauthGuild.fetch();
            await guildObj.commands.set(SLASH_COMMANDS_DATA);
            console.log(`[Bot] ⚡ Synced ${SLASH_COMMANDS_DATA.length} slash commands to: "${guildObj.name}"`);
          } catch (gErr: any) {
            console.warn(`[Bot] Could not sync commands to "${oauthGuild.name}": ${gErr.message}`);
          }
        }
      }
    }
  } catch (err) {
    console.error("[Bot] Failed to register slash commands:", err);
  }

  // 2. Automatically ensure database tables exist (PostgreSQL / SQLite)
  await ensureDatabaseSchema(prisma);

  // 3. Sync current guilds with database
  try {
    const guilds = await client.guilds.fetch();
    console.log(`[Bot] Synchronizing ${guilds.size} connected guild(s) with database...`);

    for (const oauthGuild of Array.from(guilds.values())) {
      await prisma.guildConfig.upsert({
        where: { id: oauthGuild.id },
        update: {
          name: oauthGuild.name,
          icon: oauthGuild.icon,
          botJoined: true,
        },
        create: {
          id: oauthGuild.id,
          name: oauthGuild.name,
          icon: oauthGuild.icon,
          botJoined: true,
        },
      });
      void getGreetingConfigFast(oauthGuild.id);
    }
    console.log(`[Bot] Guild synchronization complete.`);
  } catch (err) {
    console.error("[Bot] Failed to sync guilds on ready:", err);
  }

  // 4. Keep Supabase/PostgreSQL connection pool warm every 4 minutes to avoid cold query spikes
  setInterval(() => {
    prisma.$queryRaw`SELECT 1`.catch(() => null);
  }, 4 * 60 * 1000);
}
