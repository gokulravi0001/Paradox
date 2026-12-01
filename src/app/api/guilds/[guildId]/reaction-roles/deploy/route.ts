import { NextRequest, NextResponse } from "next/server";
import { authorizeGuildAdmin } from "@/lib/serverAuth";
import { prisma } from "@/lib/prisma";
import { VisualRoleDeckDeploySchema } from "@/lib/validations";
import { fetchGuildRoles, fetchBotMember, fetchGuildChannels, DiscordChannel } from "@/lib/discord";

export const dynamic = "force-dynamic";

const DISCORD_API_ENDPOINT = "https://discord.com/api/v10";

interface GuildEmojiMeta {
  id: string;
  name: string;
  animated: boolean;
}

function parseEmojiForDiscord(
  rawEmoji: string,
  guildEmojisById?: Map<string, GuildEmojiMeta>,
  guildEmojisByName?: Map<string, GuildEmojiMeta>
): { name: string; id?: string; animated?: boolean } | undefined {
  if (!rawEmoji) return undefined;
  const trimmed = rawEmoji.trim();

  // Custom emoji format: <:name:id> or <a:name:id>
  const customMatch = trimmed.match(/^<(a?):([a-zA-Z0-9_]+):([0-9]+)>$/);
  if (customMatch) {
    return {
      name: customMatch[2],
      id: customMatch[3],
      animated: customMatch[1] === "a",
    };
  }

  // Format: name:id
  const nameIdMatch = trimmed.match(/^([a-zA-Z0-9_]+):([0-9]+)$/);
  if (nameIdMatch) {
    const meta = guildEmojisById?.get(nameIdMatch[2]);
    return {
      name: nameIdMatch[1],
      id: nameIdMatch[2],
      animated: meta?.animated,
    };
  }

  // Raw numeric Discord Emoji ID (e.g. 1234567890123456789)
  if (/^\d{17,21}$/.test(trimmed)) {
    const meta = guildEmojisById?.get(trimmed);
    return {
      name: meta?.name || "emoji",
      id: trimmed,
      animated: meta?.animated,
    };
  }

  // Format: :emoji_name:
  const colonNameMatch = trimmed.match(/^:([a-zA-Z0-9_]+):$/);
  if (colonNameMatch && guildEmojisByName) {
    const meta = guildEmojisByName.get(colonNameMatch[1].toLowerCase());
    if (meta) {
      return { name: meta.name, id: meta.id, animated: meta.animated };
    }
  }

  // Unicode emoji
  return { name: trimmed };
}

export async function POST(
  request: NextRequest,
  { params }: { params: { guildId: string } }
) {
  const { guildId } = params;
  const auth = await authorizeGuildAdmin(guildId);
  if (auth.errorResponse) return auth.errorResponse;

  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    return NextResponse.json(
      { error: "Bot token is not configured or is a placeholder." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const validated = VisualRoleDeckDeploySchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validated.error.flatten() },
        { status: 400 }
      );
    }

    const { channelId, messageId: existingMessageId, title, description, color, bannerUrl, type, mode = "TOGGLE", showRoleFields = true, roles } = validated.data;

    // 0. Resolve channel: accept channel name (with or without #) or numeric ID
    let resolvedChannelId = channelId.trim().replace(/^#/, "");
    if (!/^\d{17,21}$/.test(resolvedChannelId)) {
      const guildChannels = await fetchGuildChannels(guildId);
      const cleanTarget = resolvedChannelId.toLowerCase().replace(/[\s\-_•^⭐*#]/g, "");

      const match = guildChannels.find((c: DiscordChannel) => {
        if (c.id === resolvedChannelId) return true;
        if (c.name.toLowerCase() === resolvedChannelId.toLowerCase()) return true;
        const cleanName = c.name.toLowerCase().replace(/[\s\-_•^⭐*#]/g, "");
        if (cleanName && cleanTarget && (cleanName === cleanTarget || cleanName.includes(cleanTarget) || cleanTarget.includes(cleanName))) return true;
        return false;
      });

      if (match) {
        resolvedChannelId = match.id;
      } else {
        return NextResponse.json(
          { error: `Channel '${channelId}' was not found in this Discord server. Please select it from the dropdown or paste the numeric Channel ID (Right-click channel in Discord -> Copy Channel ID).` },
          { status: 400 }
        );
      }
    }

    // 1. Verify Bot Permissions & Role Hierarchy for ALL requested roles
    const [guildRoles, botMember] = await Promise.all([
      fetchGuildRoles(guildId),
      fetchBotMember(guildId),
    ]);

    const botHighest = botMember?.highestPosition ?? 0;
    for (const r of roles) {
      let match = r.roleId ? guildRoles.find((gr) => gr.id === r.roleId) : undefined;

      if (!match && r.roleName) {
        match = guildRoles.find((gr) => gr.name.toLowerCase() === r.roleName.toLowerCase());
        if (!match) {
          const cleanReq = r.roleName.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (cleanReq) {
            match = guildRoles.find((gr) => {
              const cleanGr = gr.name.toLowerCase().replace(/[^a-z0-9]/g, "");
              return cleanGr === cleanReq || cleanGr.includes(cleanReq) || cleanReq.includes(cleanGr);
            });
          }
        }
        if (match) {
          r.roleId = match.id;
          r.roleName = match.name;
        }
      }

      const currentRoleId = r.roleId;
      if (!match && currentRoleId) {
        match = guildRoles.find((gr) => gr.name.toLowerCase() === currentRoleId.toLowerCase() || gr.id === currentRoleId);
        if (match) {
          r.roleId = match.id;
          r.roleName = match.name;
        }
      }

      if (!match) {
        return NextResponse.json(
          { error: `Role '${r.roleName || r.roleId}' does not exist in this Discord server. Please check the role name in Server Settings -> Roles or select it from the list.` },
          { status: 400 }
        );
      }
      if (match.managed) {
        return NextResponse.json(
          { error: `Role '${match.name}' is an integration/managed role and cannot be assigned.` },
          { status: 400 }
        );
      }
      if (botHighest > 0 && match.position >= botHighest) {
        return NextResponse.json(
          {
            error: `Hierarchy violation: Role '${match.name}' is higher than or equal to the bot's highest role. In Discord Server Settings -> Roles, please drag the bot's role above '${match.name}'.`,
          },
          { status: 400 }
        );
      }
    }

    // 2. Resolve Guild Custom Emojis & Build 2-Per-Row Visual Embed
    const guildEmojisById = new Map<string, GuildEmojiMeta>();
    const guildEmojisByName = new Map<string, GuildEmojiMeta>();
    try {
      const emojiRes = await fetch(`${DISCORD_API_ENDPOINT}/guilds/${guildId}/emojis`, {
        headers: { Authorization: `Bot ${botToken}` },
        cache: "no-store",
      });
      if (emojiRes.ok) {
        const rawEmojis = await emojiRes.json();
        if (Array.isArray(rawEmojis)) {
          for (const e of rawEmojis) {
            if (e?.id && e?.name) {
              const meta = { id: e.id, name: e.name, animated: Boolean(e.animated) };
              guildEmojisById.set(e.id, meta);
              guildEmojisByName.set(e.name.toLowerCase(), meta);
            }
          }
        }
      }
    } catch {
      // Non-fatal: fallback parsing still works
    }

    const embedColor = parseInt(color.replace("#", ""), 16);

    const formatRoleLine = (r: (typeof roles)[number]) => {
      const parsed = parseEmojiForDiscord(r.emoji, guildEmojisById, guildEmojisByName);
      const displayEmoji = parsed?.id
        ? `<${parsed.animated ? "a" : ""}:${parsed.name}:${parsed.id}>`
        : r.emoji;
      const descPart =
        r.description && r.description.trim().length > 0
          ? ` — *${r.description.trim()}*`
          : "";
      return `${displayEmoji}\u2002**${r.roleName}**${descPart}`;
    };

    // Arrange roles cleanly in 2 columns (2 roles per row) with even vertical spacing
    const embedFields: Array<{ name: string; value: string; inline: boolean }> = [];
    if (showRoleFields && roles.length > 0) {
      if (roles.length === 1) {
        embedFields.push({
          name: "\u200b",
          value: formatRoleLine(roles[0]),
          inline: true,
        });
      } else {
        const leftLines: string[] = [];
        const rightLines: string[] = [];
        roles.forEach((r, idx) => {
          if (idx % 2 === 0) leftLines.push(formatRoleLine(r));
          else rightLines.push(formatRoleLine(r));
        });

        // Chunk into pairs if lines exceed Discord's 1024-char field limit
        const chunkPair = (left: string[], right: string[]) => {
          let lBuf = "";
          let rBuf = "";
          for (let i = 0; i < Math.max(left.length, right.length); i++) {
            const lNext = left[i] ? (lBuf ? `${lBuf}\n\n${left[i]}` : left[i]) : lBuf;
            const rNext = right[i] ? (rBuf ? `${rBuf}\n\n${right[i]}` : right[i]) : rBuf;

            if (lNext.length > 980 || rNext.length > 980) {
              embedFields.push({ name: "\u200b", value: lBuf || "\u200b", inline: true });
              embedFields.push({ name: "\u200b", value: rBuf || "\u200b", inline: true });
              embedFields.push({ name: "\u200b", value: "\u200b", inline: false });
              lBuf = left[i] || "";
              rBuf = right[i] || "";
            } else {
              lBuf = lNext;
              rBuf = rNext;
            }
          }
          if (lBuf || rBuf) {
            embedFields.push({ name: "\u200b", value: lBuf || "\u200b", inline: true });
            embedFields.push({ name: "\u200b", value: rBuf || "\u200b", inline: true });
          }
        };

        chunkPair(leftLines, rightLines);
      }
    }

    let footerText = "Paradox Visual Role Deck • Click to Claim or Remove";
    if (mode === "UNIQUE") {
      footerText = "Paradox Visual Role Deck • Select 1 Role (Switching revokes previous)";
    } else if (mode === "VERIFY") {
      footerText = "Paradox Visual Role Deck • One-Time Claim (Verification)";
    } else if (mode === "REVERSED") {
      footerText = "Paradox Visual Role Deck • Click to Remove Role";
    }

    // Use H1 markdown heading in description so the title renders noticeably larger in Discord
    const headingBlock = title ? `# ${title}` : "";
    const fullDescription = [headingBlock, description?.trim()].filter(Boolean).join("\n\n");

    const embedPayload: Record<string, unknown> = {
      description: fullDescription || undefined,
      color: embedColor,
      footer: {
        text: footerText,
      },
      timestamp: new Date().toISOString(),
    };

    if (embedFields.length > 0) {
      embedPayload.fields = embedFields;
    }

    if (bannerUrl) {
      embedPayload.image = { url: bannerUrl };
    }

    // 3. Build Components (Buttons or Select Menu)
    const components: any[] = [];

    if (type === "BUTTON") {
      // Up to 5 buttons per ActionRow, max 5 rows (25 buttons)
      const rows: any[] = [];
      for (let i = 0; i < roles.length; i += 5) {
        const slice = roles.slice(i, i + 5);
        const actionRow = {
          type: 1, // ActionRow
          components: slice.map((r) => {
            let styleNum = 1; // Primary
            if (r.buttonStyle === "SECONDARY") styleNum = 2;
            if (r.buttonStyle === "SUCCESS") styleNum = 3;
            if (r.buttonStyle === "DANGER") styleNum = 4;

            const parsedEmoji = parseEmojiForDiscord(r.emoji, guildEmojisById, guildEmojisByName);

            return {
              type: 2, // Button
              style: styleNum,
              label: r.roleName.slice(0, 80),
              emoji: parsedEmoji,
              custom_id: `rr_role_${r.roleId}`,
            };
          }),
        };
        rows.push(actionRow);
      }
      components.push(...rows);
    } else if (type === "SELECT_MENU") {
      components.push({
        type: 1,
        components: [
          {
            type: 3, // StringSelect
            custom_id: "rr_select_menu",
            placeholder: "Select a role to claim or remove...",
            options: roles.slice(0, 25).map((r) => ({
              label: r.roleName.slice(0, 100),
              value: r.roleId as string,
              description: r.description ? r.description.slice(0, 100) : undefined,
              emoji: parseEmojiForDiscord(r.emoji, guildEmojisById, guildEmojisByName),
            })),
          },
        ],
      });
    }

    // 4. Send or Edit Message in Channel via Discord API
    const isEditing = Boolean(existingMessageId && existingMessageId.trim());
    let targetMessageId = isEditing ? existingMessageId!.trim() : "";

    const postPayload: Record<string, unknown> = {
      embeds: [embedPayload],
      components: components.length > 0 ? components : [],
    };

    const discordUrl = isEditing
      ? `${DISCORD_API_ENDPOINT}/channels/${resolvedChannelId}/messages/${targetMessageId}`
      : `${DISCORD_API_ENDPOINT}/channels/${resolvedChannelId}/messages`;

    const discordRes = await fetch(discordUrl, {
      method: isEditing ? "PATCH" : "POST",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(postPayload),
    });

    if (!discordRes.ok) {
      const errJson = await discordRes.json().catch(() => ({}));
      let friendlyError = errJson.message || `Discord API error: ${discordRes.statusText}`;

      if (errJson.code === 10008) {
        friendlyError = `Unknown Message: The message ID '${targetMessageId}' was not found in #${resolvedChannelId} or has been deleted.`;
      } else if (errJson.code === 50005) {
        friendlyError = `Cannot Edit Message: Paradox can only edit messages originally posted by Paradox.`;
      } else if (errJson.code === 50013 || errJson.message?.includes("Missing Permissions")) {
        friendlyError = `Missing Permissions: Paradox cannot post or edit in this channel. In Discord, right-click the channel -> Edit Channel -> Permissions -> Add Paradox (or bot role) and turn ON 'View Channel', 'Send Messages', and 'Embed Links'.`;
      } else if (errJson.code === 50001) {
        friendlyError = `Missing Access: Paradox cannot access this channel. Please grant Paradox permission to view this channel.`;
      }

      return NextResponse.json(
        {
          error: friendlyError,
          details: errJson,
        },
        { status: 400 }
      );
    }

    if (isEditing) {
      await prisma.reactionRole.deleteMany({
        where: {
          guildId,
          messageId: targetMessageId,
        },
      });
    } else {
      const createdMsg = await discordRes.json();
      targetMessageId = createdMsg.id;
    }

    const messageId = targetMessageId;

    // 5. If Mode is REACTION, add reactions sequentially
    if (type === "REACTION") {
      for (const r of roles) {
        try {
          const parsed = parseEmojiForDiscord(r.emoji, guildEmojisById, guildEmojisByName);
          // Discord Reaction API requires name:id for custom emojis (without < > or a:)
          const reactionIdentifier = parsed?.id ? `${parsed.name}:${parsed.id}` : r.emoji.trim();
          const encodedEmoji = encodeURIComponent(reactionIdentifier);
          await fetch(
            `${DISCORD_API_ENDPOINT}/channels/${resolvedChannelId}/messages/${messageId}/reactions/${encodedEmoji}/@me`,
            {
              method: "PUT",
              headers: { Authorization: `Bot ${botToken}` },
            }
          );
        } catch {
          // Continue adding remaining reactions
        }
      }
    }

    // 6. Save Mappings in Database
    for (const r of roles) {
      await prisma.reactionRole.create({
        data: {
          guildId,
          channelId: resolvedChannelId,
          messageId,
          emoji: r.emoji,
          roleId: r.roleId as string,
          roleName: r.roleName,
          description: r.description || null,
          type,
          mode: mode || "TOGGLE",
          imageUrl: r.imageUrl || null,
          bannerUrl: bannerUrl || null,
          confirmGif: r.confirmGif || null,
          requiredRoleId: r.requiredRoleId || null,
          buttonStyle: r.buttonStyle || "PRIMARY",
        },
      });
    }

    // 7. Audit Log
    await prisma.auditLog.create({
      data: {
        guildId,
        userId: auth.context!.user.id,
        action: isEditing ? "EDIT_VISUAL_ROLE_DECK" : "DEPLOY_VISUAL_ROLE_DECK",
        details: JSON.stringify({
          channelId: resolvedChannelId,
          messageId,
          type,
          mode: mode || "TOGGLE",
          roleCount: roles.length,
          title,
          isEditing,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      messageId,
      channelId: resolvedChannelId,
      roleCount: roles.length,
      isEditing,
    });
  } catch (err: unknown) {
    console.error("[API:VisualRoleDeck:Deploy] Error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to deploy visual role deck." },
      { status: 500 }
    );
  }
}
