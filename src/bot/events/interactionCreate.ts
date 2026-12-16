import {
  Interaction,
  GuildMember,
  EmbedBuilder,
  PermissionsBitField,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} from "discord.js";
import { prisma } from "@/lib/prisma";
import { handleSlashCommand, buildMassRoleSummaryEmbed } from "../commands";
import { ensureAdminIdeasChannel } from "../services/channelManager";
import { parseMassRoleInput, executeMassRoleCreation, RoleStyle } from "@/lib/discord";

// In-memory cache to debounce accidental double-clicks from members
const recentSubmissions = new Map<string, number>();

export async function onInteractionCreate(interaction: Interaction) {
  // 1. Handle Slash Commands & Context Menu Commands
  if (interaction.isChatInputCommand() || interaction.isMessageContextMenuCommand()) {
    await handleSlashCommand(interaction as any).catch(async (err: any) => {
      console.error("[Bot:SlashCommand] Error executing command:", err);
      const errMsg = `❌ Command error: ${err?.message || "An unexpected error occurred."}`;
      try {
        if (interaction.deferred) {
          await interaction.editReply({ content: errMsg });
        } else if (!interaction.replied) {
          await interaction.reply({ content: errMsg, ephemeral: true });
        }
      } catch {}
    });
    return;
  }

  // Only process button clicks and select menus in guilds
  if (!interaction.inGuild() || !interaction.guild) return;

  if (interaction.isButton()) {
    // Dismiss video preview button
    if (interaction.customId.startsWith("rr_del_video_")) {
      const authorId = interaction.customId.replace("rr_del_video_", "");
      const isAuthor = interaction.user.id === authorId;
      const isMod =
        interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages) ||
        interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);

      if (isAuthor || isMod) {
        await interaction.message.delete().catch(() => null);
        return;
      } else {
        return interaction.reply({
          content: "❌ Only the author who shared this link or server moderators can dismiss this preview.",
          ephemeral: true,
        });
      }
    }

    if (interaction.customId.startsWith("rr_role_")) {
      const roleId = interaction.customId.replace("rr_role_", "");
      await handleRoleToggle(interaction, roleId);
      return;
    }

    // Delete temporary ideas channel button (Admins & Owner only)
    if (interaction.customId.startsWith("delete_temp_channel_")) {
      const isOwner = interaction.guild?.ownerId === interaction.user.id;
      const isAdmin =
        interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator) ||
        interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild);

      if (!isOwner && !isAdmin) {
        return interaction.reply({
          content: "❌ Only the server owner and administrators can delete this temporary channel.",
          ephemeral: true,
        });
      }

      await interaction.reply({
        content: "🗑️ Closing and deleting this temporary channel in 2 seconds...",
        ephemeral: true,
      });

      setTimeout(async () => {
        await (interaction.channel as any)?.delete("Temporary announcement ideas channel closed by admin").catch(() => null);
      }, 2000);
      return;
    }

    // Typable Announcement "💡 Type Your Idea / Feedback" button
    if (interaction.customId.startsWith("announcement_idea_")) {
      const announcementId = interaction.customId.replace("announcement_idea_", "");
      const modal = new ModalBuilder()
        .setCustomId(`announcement_modal_${announcementId}`)
        .setTitle("💡 Submit Your Idea")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId("idea_text")
              .setLabel("Your Idea / Suggestion")
              .setStyle(TextInputStyle.Paragraph)
              .setPlaceholder("Type your ideas, thoughts, or suggestions below...")
              .setMinLength(2)
              .setMaxLength(1000)
              .setRequired(true)
          )
        );
      return await interaction.showModal(modal);
    }
  } else if (interaction.isModalSubmit()) {
    // Handle /massrole Modal submission
    if (interaction.customId.startsWith("massrole_modal_")) {
      const guild = interaction.guild;
      if (!guild) {
        return interaction.reply({ content: "❌ This can only be used inside a server.", ephemeral: true });
      }

      const canManageRoles =
        interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageRoles) ||
        interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);

      if (!canManageRoles) {
        return interaction.reply({
          content: "⛔ You need **Manage Roles** permissions to create roles.",
          ephemeral: true,
        });
      }

      const [, , styleChoice, hoistFlag, mentionableFlag] = interaction.customId.split("_");
      const rawList = interaction.fields.getTextInputValue("roles_list")?.trim() || "";

      await interaction.deferReply({ ephemeral: true }).catch(() => null);

      const entries = parseMassRoleInput(rawList, (styleChoice as RoleStyle | "AUTO") || "AUTO");
      if (entries.length === 0) {
        return interaction.editReply({
          content: "❌ No valid roles found. Use format: `Role Name, #Color1, #Color2` (one per line).",
        });
      }

      const result = await executeMassRoleCreation(guild.id, entries, {
        hoist: hoistFlag === "1",
        mentionable: mentionableFlag === "1",
      });
      const embed = buildMassRoleSummaryEmbed(guild.name, result, entries.length);
      return interaction.editReply({ embeds: [embed] });
    }

    // Handle submission of ideas from Typable Announcement Modal
    if (interaction.customId.startsWith("announcement_modal_")) {
      const announcementId = interaction.customId.replace("announcement_modal_", "");
      const ideaText = interaction.fields.getTextInputValue("idea_text")?.trim();

      // Immediately acknowledge interaction to Discord within milliseconds so modal closes cleanly
      // and Discord never shows the red "Something went wrong" timeout banner
      await interaction.deferReply({ ephemeral: true }).catch(() => null);

      if (!ideaText) {
        return interaction.editReply({
          content: "❌ Idea text cannot be empty.",
        });
      }

      // Prevent accidental rapid duplicate submissions from the same user
      const dedupKey = `${interaction.user.id}_${announcementId}_${ideaText}`;
      const lastSubmit = recentSubmissions.get(dedupKey);
      if (lastSubmit && Date.now() - lastSubmit < 6000) {
        return interaction.editReply({
          content: "✅ You have already submitted this response! Thank you for your feedback.",
        });
      }
      recentSubmissions.set(dedupKey, Date.now());

      // Clean up old debounce keys after 1 minute
      setTimeout(() => recentSubmissions.delete(dedupKey), 60000);

      try {
        const announcement = await prisma.announcement.findUnique({
          where: { id: announcementId },
        });

        if (!announcement) {
          return interaction.editReply({
            content: "⚠️ Announcement record not found.",
          });
        }

        const avatarUrl = interaction.user.displayAvatarURL({ extension: "png", size: 256 });
        const userTag = interaction.user.tag || interaction.user.username;

        // 1. Save submitted idea to database
        await prisma.announcementResponse.create({
          data: {
            announcementId: announcement.id,
            userId: interaction.user.id,
            userTag,
            userAvatar: avatarUrl,
            content: ideaText,
          },
        });

        // 2. Post to the temporary private channel for Admins & Owner
        if (interaction.guild) {
          try {
            const adminChannel = await ensureAdminIdeasChannel(
              interaction.guild,
              announcement,
              announcement.threadName || announcement.title || undefined
            );

            if (adminChannel && "send" in adminChannel) {
              const submissionEmbed = new EmbedBuilder()
                .setColor(0xf59e0b)
                .setAuthor({
                  name: `${userTag} (@${interaction.user.username})`,
                  iconURL: avatarUrl,
                })
                .setTitle("💡 New Submission Received")
                .addFields(
                  {
                    name: "👤 Submitter",
                    value: `<@${interaction.user.id}> (\`${userTag}\`)`,
                    inline: true,
                  },
                  {
                    name: "🆔 User ID",
                    value: `\`${interaction.user.id}\``,
                    inline: true,
                  },
                  {
                    name: "📢 Source Announcement",
                    value: announcement.messageId
                      ? `[Jump to Message](https://discord.com/channels/${interaction.guild.id}/${announcement.channelId}/${announcement.messageId})`
                      : `<#${announcement.channelId}>`,
                    inline: true,
                  },
                  {
                    name: "📝 Submission Content",
                    value: ideaText.length > 1000 ? `${ideaText.slice(0, 995)}...` : ideaText,
                  }
                )
                .setFooter({ text: "Paradox • Private Admin Response Log" })
                .setTimestamp();

              await (adminChannel as any).send({ embeds: [submissionEmbed] });
            }
          } catch (adminChanErr: any) {
            console.warn("[Bot:AnnouncementIdea] Notice: Could not post to admin channel:", adminChanErr?.message);
          }
        }

        // 3. If a public thread is also attached, post it there as well
        if (announcement.threadId && interaction.guild) {
          try {
            const thread = await interaction.guild.channels.fetch(announcement.threadId).catch(() => null);
            if (thread && "send" in thread) {
              await (thread as any).send({
                content: `💡 **New Idea from <@${interaction.user.id}>:**\n> ${ideaText.replace(/\n/g, "\n> ")}`,
              });
            }
          } catch (err: any) {
            console.warn("[Bot:AnnouncementIdea] Notice: Could not forward to thread:", err?.message);
          }
        }

        return interaction.editReply({
          content: `✅ **Thank you, <@${interaction.user.id}>!** Your idea has been securely sent to the server admins and owner!`,
        });
      } catch (err: any) {
        console.error("[Bot:AnnouncementModal] Error saving idea:", err);
        return interaction.editReply({
          content: "❌ Failed to submit your idea. Please try again.",
        });
      }
    }
  } else if (interaction.isStringSelectMenu()) {
    if (interaction.customId.startsWith("rr_select_")) {
      const selectedRoleId = interaction.values[0];
      if (selectedRoleId) {
        await handleRoleToggle(interaction, selectedRoleId);
      }
    }
  }
}

async function handleRoleToggle(interaction: any, roleId: string) {
  try {
    const guild = interaction.guild;
    const member = interaction.member as GuildMember;

    if (!member || !guild) {
      return interaction.reply({
        content: "Could not retrieve your server member profile.",
        ephemeral: true,
      });
    }

    // 1. Fetch Target Role
    const role = await guild.roles.fetch(roleId).catch(() => null);
    if (!role) {
      return interaction.reply({
        content: "⚠️ The selected role no longer exists in this server.",
        ephemeral: true,
      });
    }

    // 2. Validate Bot Permissions & Hierarchy
    const botMember = await guild.members.fetchMe().catch(() => null);
    if (!botMember || !botMember.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({
        content: "⚠️ The bot lacks the **Manage Roles** permission to assign this role.",
        ephemeral: true,
      });
    }

    if (role.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `⚠️ Role Hierarchy Conflict: **${role.name}** is positioned higher than or equal to the bot's highest role. An administrator must move the bot's role above **${role.name}**.`,
        ephemeral: true,
      });
    }

    // 3. Find Visual Configuration in Database (prioritize current message)
    const messageId = interaction.message?.id;
    let mapping = null;
    if (messageId) {
      mapping = await prisma.reactionRole.findFirst({
        where: {
          guildId: guild.id,
          roleId: role.id,
          messageId,
        },
      });
    }
    if (!mapping) {
      mapping = await prisma.reactionRole.findFirst({
        where: {
          guildId: guild.id,
          roleId: role.id,
        },
      });
    }

    const mode = mapping?.mode || "TOGGLE";

    // 4. Prerequisite Check (if requiredRoleId is set)
    if (mapping?.requiredRoleId && !member.roles.cache.has(mapping.requiredRoleId)) {
      return interaction.reply({
        content: `🔒 **Prerequisite Required:** You must have the <@&${mapping.requiredRoleId}> role before you can claim **${role.name}**.`,
        ephemeral: true,
      });
    }

    const hasRole = member.roles.cache.has(role.id);

    // MODE: VERIFY (One-time claim only)
    if (mode === "VERIFY") {
      if (hasRole) {
        return interaction.reply({
          content: `✅ You have already verified and claimed the **${role.name}** role.`,
          ephemeral: true,
        });
      }
      await member.roles.add(role, "Paradox Verification role claim");
      return sendRoleClaimResponse(interaction, role, mapping);
    }

    // MODE: REVERSED (Removes role upon click)
    if (mode === "REVERSED") {
      if (hasRole) {
        await member.roles.remove(role, "Paradox Reversed role unclaim");
        return sendRoleRemoveResponse(interaction, role, mapping);
      } else {
        return interaction.reply({
          content: `ℹ️ You do not currently have the **${role.name}** role.`,
          ephemeral: true,
        });
      }
    }

    // MODE: UNIQUE (Radio single-choice: removes other roles in same panel)
    if (mode === "UNIQUE") {
      if (hasRole) {
        await member.roles.remove(role, "Paradox Unique role toggle");
        return sendRoleRemoveResponse(interaction, role, mapping);
      } else {
        const removedNames: string[] = [];
        const targetMessageId = mapping?.messageId || interaction.message?.id;

        // 1. Remove sibling roles recorded in database for this panel
        if (targetMessageId) {
          const siblingMappings = await prisma.reactionRole.findMany({
            where: {
              guildId: guild.id,
              messageId: targetMessageId,
              roleId: { not: role.id },
            },
          });

          for (const sib of siblingMappings) {
            if (member.roles.cache.has(sib.roleId)) {
              const sibRole =
                guild.roles.cache.get(sib.roleId) ||
                (await guild.roles.fetch(sib.roleId).catch(() => null));
              if (sibRole) removedNames.push(sibRole.name);
              await member.roles.remove(sib.roleId, "Paradox Unique mode swap").catch(() => null);
            }
          }
        }

        // 2. Also inspect the message's actual button rows to remove any active sibling role
        if (interaction.message?.components) {
          for (const row of interaction.message.components) {
            if ("components" in row && Array.isArray(row.components)) {
              for (const comp of row.components) {
                if (comp.customId && comp.customId.startsWith("rr_role_")) {
                  const compRoleId = comp.customId.replace("rr_role_", "");
                  if (compRoleId !== role.id && member.roles.cache.has(compRoleId)) {
                    const sibRole =
                      guild.roles.cache.get(compRoleId) ||
                      (await guild.roles.fetch(compRoleId).catch(() => null));
                    if (sibRole && !removedNames.includes(sibRole.name)) {
                      removedNames.push(sibRole.name);
                    }
                    await member.roles.remove(compRoleId, "Paradox Unique mode swap").catch(() => null);
                  }
                }
              }
            }
          }
        }

        await member.roles.add(role, "Paradox Unique mode claim");
        return sendRoleClaimResponse(interaction, role, mapping, removedNames);
      }
    }

    // MODE: TOGGLE (Default)
    if (hasRole) {
      await member.roles.remove(role, "Visual Role Deck unclaim");
      return sendRoleRemoveResponse(interaction, role, mapping);
    } else {
      await member.roles.add(role, "Visual Role Deck claim");
      return sendRoleClaimResponse(interaction, role, mapping);
    }
  } catch (err: unknown) {
    console.error("[Bot:RoleInteraction] Error toggling role:", err);
    if (!interaction.replied) {
      return interaction.reply({
        content: "An unexpected error occurred while processing your role selection.",
        ephemeral: true,
      });
    }
  }
}

async function sendRoleClaimResponse(
  interaction: any,
  role: any,
  mapping: any,
  removedNames?: string[]
) {
  let descriptionText = `You have successfully equipped the **${role.name}** role.`;
  if (removedNames && removedNames.length > 0) {
    descriptionText = `✨ Equipped **${role.name}**!\n\n🔄 Revoked previous role: **${removedNames.join(", ")}**`;
  } else if (mapping?.description) {
    descriptionText = `You received the **${role.name}** role!\n\n**Perks & Details:**\n${mapping.description}`;
  }

  const addEmbed = new EmbedBuilder()
    .setColor(role.color || 0x5865f2)
    .setTitle(`✨ Role Equipped: ${role.name}`)
    .setDescription(descriptionText)
    .setTimestamp();

  if (mapping?.imageUrl) {
    addEmbed.setThumbnail(mapping.imageUrl);
  }

  if (mapping?.confirmGif) {
    addEmbed.setImage(mapping.confirmGif);
  } else if (mapping?.imageUrl && !mapping?.confirmGif) {
    addEmbed.setImage(mapping.imageUrl);
  }

  return interaction.reply({
    embeds: [addEmbed],
    ephemeral: true,
  });
}

async function sendRoleRemoveResponse(interaction: any, role: any, mapping: any) {
  const removeEmbed = new EmbedBuilder()
    .setColor(0xed4245)
    .setTitle(`Role Removed: ${role.name}`)
    .setDescription(`You have removed the **${role.name}** role from your profile.`)
    .setTimestamp();

  if (mapping?.imageUrl) {
    removeEmbed.setThumbnail(mapping.imageUrl);
  }

  return interaction.reply({
    embeds: [removeEmbed],
    ephemeral: true,
  });
}
