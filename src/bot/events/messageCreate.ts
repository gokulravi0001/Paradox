import {
  Message,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { extractAndTransformVideoUrls } from "../services/videoTransformer";
import { getGreetingConfigFast } from "../services/memberGreeting";
import { handleTextCommand } from "../commands";

export async function onMessageCreate(message: Message) {
  // Ignore bot messages and webhooks
  if (message.author.bot || message.webhookId) return;
  if (!message.guild || !("send" in message.channel)) return;

  const content = message.content;
  if (!content) return;

  const guildId = message.guild.id;
  const channelId = message.channel.id;

  // Fast-path exit: if message has no URL and doesn't start with a common prefix,
  // check cached config only if we actually have a cached custom prefix; otherwise skip DB completely!
  const hasHttp = content.includes("http");
  const startsWithCommonPrefix =
    content.startsWith("$") || content.startsWith("!") || content.startsWith(".");

  try {
    // 1. Get guild configuration from in-memory cache (0ms on hit)
    const config = await getGreetingConfigFast(guildId);

    // Default prefix is $
    const prefix = config?.prefix || "$";

    // 2. Check for Prefix Commands (supports server prefix as well as standard $ or ! or .)
    const isCustomPrefix = content.startsWith(prefix);
    const usedPrefix = isCustomPrefix ? prefix : startsWithCommonPrefix ? content[0] : null;

    if (usedPrefix) {
      await handleTextCommand(message, usedPrefix);
      return;
    }

    // 3. Process Video Embed Fixer only if message contains a link and fixer is enabled
    if (!hasHttp || !config || !config.videoFixerEnabled) return;

    // Check if channel is ignored
    let ignoredChannels: string[] = [];
    try {
      ignoredChannels = JSON.parse(config.videoFixerIgnoredChannels || "[]");
    } catch {
      ignoredChannels = [];
    }

    if (ignoredChannels.includes(channelId)) return;

    // Get enabled providers
    let enabledProviders: string[] = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"];
    try {
      if (config.videoFixerProviders) {
        enabledProviders = JSON.parse(config.videoFixerProviders);
      }
    } catch {
      enabledProviders = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"];
    }

    if (enabledProviders.length === 0) return;

    // Extract and transform supported video URLs
    const transformedLinks = extractAndTransformVideoUrls(message.content, enabledProviders);
    if (transformedLinks.length === 0) return;

    // Post embed links with optional 🗑️ delete button for author
    const linksList = transformedLinks.map((t) => t.transformedUrl).join("\n");
    const replyText = `🎥 **Enhanced Video Embed** (shared by <@${message.author.id}>):\n${linksList}`;

    const sendPayload: Record<string, unknown> = {
      content: replyText,
      allowedMentions: { users: [] },
    };

    if (config.videoFixerDeleteButton !== false) {
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`rr_del_video_${message.author.id}`)
          .setLabel("Dismiss Preview")
          .setEmoji("🗑️")
          .setStyle(ButtonStyle.Secondary)
      );
      sendPayload.components = [row];
    }

    await message.channel.send(sendPayload as any);

    // If bot has permission, suppress default embed on original message to avoid duplicate cluttered previews
    const botMember = message.guild.members.me;
    if (botMember && botMember.permissionsIn(message.channel.id).has(PermissionFlagsBits.ManageMessages)) {
      await message.suppressEmbeds(true).catch(() => null);
    }
  } catch (err) {
    console.error(`[Bot:MessageCreate] Error processing message in guild ${guildId}:`, err);
  }
}
