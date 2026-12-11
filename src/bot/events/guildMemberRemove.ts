import { GuildMember, PartialGuildMember, TextChannel } from "discord.js";
import {
  getGreetingConfigFast,
  createTagReplacer,
  buildGreetingEmbed,
} from "../services/memberGreeting";

export async function onGuildMemberRemove(member: GuildMember | PartialGuildMember) {
  if (member.user?.bot) return;

  const startedAt = Date.now();
  const guildId = member.guild.id;

  try {
    const config = await getGreetingConfigFast(guildId);
    const configMs = Date.now() - startedAt;
    if (!config || !config.goodbyeEnabled || !config.goodbyeChannelId) return;

    const channel = (member.guild.channels.cache.get(config.goodbyeChannelId) ||
      (await member.guild.channels.fetch(config.goodbyeChannelId).catch(() => null))) as
      | TextChannel
      | null;
    if (!channel || !channel.isTextBased()) return;

    const userPfp = member.user
      ? member.user.displayAvatarURL({ extension: "png", size: 256 })
      : "https://cdn.discordapp.com/embed/avatars/0.png";
    const userDisplayName =
      (member as any).displayName || member.user?.globalName || member.user?.username || "A member";
    const userName = member.user?.username || "A member";

    const replaceTags = createTagReplacer(member.guild, {
      id: member.id,
      mentionOrHandle: `@${userDisplayName}`,
      displayName: userDisplayName,
      username: userName,
      avatarUrl: userPfp,
    });

    const messageContent = config.goodbyeMessage ? replaceTags(config.goodbyeMessage) : undefined;
    const embed = config.goodbyeEmbed
      ? buildGreetingEmbed(config.goodbyeEmbed, replaceTags, userDisplayName, userPfp, 0xda373c)
      : undefined;

    if (messageContent || embed) {
      await channel
        .send({
          content: messageContent || undefined,
          embeds: embed ? [embed] : undefined,
        })
        .then(() => {
          console.log(
            `[Bot:Goodbye] Sent to #${channel.name} in ${Date.now() - startedAt}ms (config=${configMs}ms)`
          );
        })
        .catch((err) => {
          console.error(`[Bot:Goodbye] Failed to send goodbye message to #${channel.name}:`, err.message);
        });
    }
  } catch (err) {
    console.error("[Bot:Goodbye] Error processing guildMemberRemove:", err);
  }
}
