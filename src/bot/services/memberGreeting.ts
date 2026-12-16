import { Guild, EmbedBuilder } from "discord.js";
import { prisma } from "@/lib/prisma";

export interface GreetingGuildConfig {
  prefix: string;
  videoFixerEnabled: boolean;
  videoFixerProviders: string;
  videoFixerIgnoredChannels: string;
  videoFixerDeleteButton: boolean;
  welcomeEnabled: boolean;
  welcomeChannelId: string | null;
  welcomeMessage: string | null;
  welcomeEmbed: string | null;
  welcomeRoleId: string | null;
  welcomeDmEnabled: boolean;
  welcomeDmMessage: string | null;
  goodbyeEnabled: boolean;
  goodbyeChannelId: string | null;
  goodbyeMessage: string | null;
  goodbyeEmbed: string | null;
}

interface CacheEntry {
  config: GreetingGuildConfig | null;
  fetchedAt: number;
}

const CACHE_FRESH_MS = 15_000; // 15s fresh
const CACHE_STALE_MS = 24 * 60 * 60_000; // 24h stale-while-revalidate (never block join/leave on remote DB!)
const greetingConfigCache = new Map<string, CacheEntry>();
const inflightFetches = new Map<string, Promise<GreetingGuildConfig | null>>();

async function fetchGreetingConfigFromDb(guildId: string): Promise<GreetingGuildConfig | null> {
  const existing = inflightFetches.get(guildId);
  if (existing) return existing;

  const promise = prisma.guildConfig
    .findUnique({
      where: { id: guildId },
      select: {
        prefix: true,
        videoFixerEnabled: true,
        videoFixerProviders: true,
        videoFixerIgnoredChannels: true,
        videoFixerDeleteButton: true,
        welcomeEnabled: true,
        welcomeChannelId: true,
        welcomeMessage: true,
        welcomeEmbed: true,
        welcomeRoleId: true,
        welcomeDmEnabled: true,
        welcomeDmMessage: true,
        goodbyeEnabled: true,
        goodbyeChannelId: true,
        goodbyeMessage: true,
        goodbyeEmbed: true,
      },
    })
    .then((config) => {
      greetingConfigCache.set(guildId, { config, fetchedAt: Date.now() });
      return config;
    })
    .catch(() => null)
    .finally(() => {
      inflightFetches.delete(guildId);
    });

  inflightFetches.set(guildId, promise);
  return promise;
}

/**
 * Get guild welcome/goodbye config with stale-while-revalidate caching
 * so join/leave messages fire immediately without waiting on remote DB round-trips.
 */
export async function getGreetingConfigFast(guildId: string): Promise<GreetingGuildConfig | null> {
  const entry = greetingConfigCache.get(guildId);
  const age = entry ? Date.now() - entry.fetchedAt : Infinity;

  if (entry && age < CACHE_FRESH_MS) {
    return entry.config;
  }

  if (entry && age < CACHE_STALE_MS) {
    // Return cached immediately (0ms) and refresh asynchronously in background
    void fetchGreetingConfigFromDb(guildId);
    return entry.config;
  }

  return fetchGreetingConfigFromDb(guildId);
}

/**
 * Pre-build a fast tag replacer for a single join/leave event.
 * Avoids compiling channel RegExps unless `{#` is actually present in the text.
 */
export function createTagReplacer(
  guild: Guild,
  userInfo: {
    id: string;
    mentionOrHandle: string;
    displayName: string;
    username: string;
    avatarUrl: string;
  }
) {
  const serverName = guild.name;
  const memberCount = String(guild.memberCount);
  const serverIcon =
    guild.iconURL({ extension: "png", size: 256 }) ||
    "https://cdn.discordapp.com/embed/avatars/0.png";

  let channelNameMap: Map<string, string> | null = null;
  const getChannelMap = () => {
    if (channelNameMap) return channelNameMap;
    channelNameMap = new Map<string, string>();
    for (const [, ch] of guild.channels.cache) {
      if (ch) {
        channelNameMap.set(ch.name.toLowerCase(), ch.id);
      }
    }
    return channelNameMap;
  };

  return (text?: string | null): string => {
    if (!text) return "";
    let s = text
      .replace(/{user\.mention}/g, userInfo.mentionOrHandle)
      .replace(/{user\.displayName}/gi, userInfo.displayName)
      .replace(/{user\.display_name}/gi, userInfo.displayName)
      .replace(/{user\.name}/g, userInfo.displayName)
      .replace(/{user\.username}/g, userInfo.username)
      .replace(/{user\.tag}/g, `@${userInfo.username}`)
      .replace(/{user\.handle}/g, `@${userInfo.username}`)
      .replace(/{user\.avatar}/g, userInfo.avatarUrl)
      .replace(/{user\.pfp}/g, userInfo.avatarUrl)
      .replace(/{user\.id}/g, userInfo.id)
      .replace(/{server\.name}/g, serverName)
      .replace(/{server\.member_count}/g, memberCount)
      .replace(/{server\.icon}/g, serverIcon);

    if (s.includes("{#")) {
      const chMap = getChannelMap();
      s = s.replace(/\{#\s*([^}]+?)\s*\}/g, (full, rawName: string) => {
        if (/^\d{17,21}$/.test(rawName)) return `<#${rawName}>`;
        const exact = chMap.get(rawName.toLowerCase());
        if (exact) return `<#${exact}>`;

        const lower = rawName.toLowerCase();
        const kw = lower.startsWith("rule")
          ? "rule"
          : lower.startsWith("role")
          ? "role"
          : lower.startsWith("announc")
          ? "announc"
          : lower.startsWith("general") || lower.startsWith("chat")
          ? "chat"
          : null;

        if (kw) {
          for (const [name, id] of chMap) {
            if (name.includes(kw) || (kw === "chat" && name.includes("general"))) {
              return `<#${id}>`;
            }
          }
        }
        return full;
      });
    }

    return s;
  };
}

export function buildGreetingEmbed(
  rawJson: string,
  replaceTags: (text?: string | null) => string,
  userDisplayName: string,
  userPfp: string,
  defaultColor: number
): EmbedBuilder | undefined {
  try {
    const raw = JSON.parse(rawJson);
    const embed = new EmbedBuilder();

    if (raw.title) {
      const titleHeader = replaceTags(raw.title).replace(/<@!?\d+>/g, `@${userDisplayName}`);
      embed.setTitle(titleHeader);
    }
    if (raw.description) embed.setDescription(replaceTags(raw.description));
    if (raw.color) {
      embed.setColor(parseInt(raw.color.replace("#", ""), 16) || defaultColor);
    } else {
      embed.setColor(defaultColor);
    }

    if (raw.authorName) {
      const authorHeader = replaceTags(raw.authorName).replace(/<@!?\d+>/g, `@${userDisplayName}`);
      embed.setAuthor({
        name: authorHeader,
        iconURL: raw.authorIconUrl ? replaceTags(raw.authorIconUrl) : userPfp,
      });
    }

    if (raw.thumbnailUrl) {
      const thumb = replaceTags(raw.thumbnailUrl);
      if (thumb.includes("http")) embed.setThumbnail(thumb);
    }

    if (raw.imageUrl) {
      const img = replaceTags(raw.imageUrl);
      if (img.includes("http")) embed.setImage(img);
    }

    if (raw.footerText) {
      embed.setFooter({
        text: replaceTags(raw.footerText),
        iconURL: raw.footerIconUrl ? replaceTags(raw.footerIconUrl) : undefined,
      });
    }

    if (raw.fields && Array.isArray(raw.fields) && raw.fields.length > 0) {
      const validFields = raw.fields
        .map((f: { name: string; value: string; inline?: boolean }) => ({
          name: (replaceTags(f.name) || f.name || "Field").slice(0, 256),
          value: (replaceTags(f.value) || f.value || "—").slice(0, 1024),
          inline: Boolean(f.inline),
        }))
        .filter((f: { name: string; value: string }) => f.name.trim().length > 0 && f.value.trim().length > 0);

      if (validFields.length > 0) {
        embed.addFields(validFields);
      }
    }

    if (raw.timestamp) {
      embed.setTimestamp();
    }

    return embed;
  } catch (err) {
    console.error("[Bot:Greeting] Error parsing embed JSON:", err);
    return undefined;
  }
}
