import { GuildMember, TextChannel } from "discord.js";
import {
  getGreetingConfigFast,
  createTagReplacer,
  buildGreetingEmbed,
} from "../services/memberGreeting";

export async function onGuildMemberAdd(member: GuildMember) {
  if (member.user.bot) return;

  const startedAt = Date.now();
  const guildId = member.guild.id;

  try {
    const config = await getGreetingConfigFast(guildId);
    const configMs = Date.now() - startedAt;
    if (!config) return;

    const userPfp = member.user.displayAvatarURL({ extension: "png", size: 256 });
    const userDisplayName = member.displayName || member.user.globalName || member.user.username;
    const replaceTags = createTagReplacer(member.guild, {
      id: member.id,
      mentionOrHandle: `<@${member.id}>`,
      displayName: userDisplayName,
      username: member.user.username,
      avatarUrl: userPfp,
    });

    const tasks: Promise<unknown>[] = [];

    // 1. Send Welcome Channel Message immediately (do not wait for auto-role!)
    if (config.welcomeEnabled && config.welcomeChannelId) {
      tasks.push(
        (async () => {
          const channel = (member.guild.channels.cache.get(config.welcomeChannelId!) ||
            (await member.guild.channels.fetch(config.welcomeChannelId!).catch(() => null))) as
            | TextChannel
            | null;

          if (channel && channel.isTextBased()) {
            const messageContent = config.welcomeMessage ? replaceTags(config.welcomeMessage) : undefined;
            const embed = config.welcomeEmbed
              ? buildGreetingEmbed(config.welcomeEmbed, replaceTags, userDisplayName, userPfp, 0x5865f2)
              : undefined;

            if (messageContent || embed) {
              await channel
                .send({
                  content: messageContent || undefined,
                  embeds: embed ? [embed] : undefined,
                })
                .then(() => {
                  console.log(
                    `[Bot:Welcome] Sent to #${channel.name} in ${Date.now() - startedAt}ms (config=${configMs}ms)`
                  );
                })
                .catch((err) => {
                  console.error(`[Bot:Welcome] Failed to send welcome message to #${channel.name}:`, err.message);
                });
            }
          }
        })()
      );
    }

    // 2. Assign Auto-Role in parallel
    if (config.welcomeRoleId) {
      tasks.push(
        member.roles.add(config.welcomeRoleId).catch((err) => {
          console.warn(
            `[Bot:Welcome] Failed to assign auto-role ${config.welcomeRoleId} to ${member.user.tag}:`,
            err.message
          );
        })
      );
    }

    // 3. Send Welcome DM in parallel
    if (config.welcomeDmEnabled && config.welcomeDmMessage) {
      const dmText = replaceTags(config.welcomeDmMessage);
      tasks.push(member.send(dmText).catch(() => {}));
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  } catch (err) {
    console.error("[Bot:Welcome] Error processing guildMemberAdd:", err);
  }
}
