import { NextRequest, NextResponse } from "next/server";
import { authorizeGuildAdmin } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

const DISCORD_API_ENDPOINT = "https://discord.com/api/v10";

export interface DiscordGuildEmojiItem {
  id: string;
  name: string;
  animated: boolean;
  available: boolean;
  url: string;
  tag: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { guildId: string } }
) {
  const { guildId } = params;
  const auth = await authorizeGuildAdmin(guildId);
  if (auth.errorResponse) return auth.errorResponse;

  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    return NextResponse.json({ emojis: [] });
  }

  try {
    const res = await fetch(`${DISCORD_API_ENDPOINT}/guilds/${guildId}/emojis`, {
      headers: { Authorization: `Bot ${botToken}` },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ emojis: [] });
    }

    const raw = await res.json();
    const emojis: DiscordGuildEmojiItem[] = (Array.isArray(raw) ? raw : [])
      .filter((e: any) => e.id && e.name && e.available !== false)
      .map((e: any) => {
        const animated = Boolean(e.animated);
        const ext = animated ? "gif" : "png";
        return {
          id: e.id,
          name: e.name,
          animated,
          available: e.available !== false,
          url: `https://cdn.discordapp.com/emojis/${e.id}.${ext}?size=64`,
          tag: animated ? `<a:${e.name}:${e.id}>` : `<:${e.name}:${e.id}>`,
        };
      });

    return NextResponse.json({ emojis });
  } catch (err) {
    console.error(`[API:Emojis] Error fetching emojis for ${guildId}:`, err);
    return NextResponse.json({ error: "Failed to fetch guild emojis" }, { status: 500 });
  }
}
