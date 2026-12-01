import { NextRequest, NextResponse } from "next/server";
import { authorizeGuildAdmin } from "@/lib/serverAuth";
import { prisma } from "@/lib/prisma";
import { fetchBotGuildProfile, updateBotGuildProfile } from "@/lib/discord";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { guildId: string } }
) {
  const { guildId } = params;
  const auth = await authorizeGuildAdmin(guildId);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const profile = await fetchBotGuildProfile(guildId);
    if (!profile) {
      return NextResponse.json(
        { error: "Bot is not in this server or bot token is unavailable." },
        { status: 404 }
      );
    }

    return NextResponse.json({ profile });
  } catch (err: any) {
    console.error(`[API:BotProfile:GET] Error:`, err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch bot server profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { guildId: string } }
) {
  const { guildId } = params;
  const auth = await authorizeGuildAdmin(guildId);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const { avatarDataUri, imageUrl, nick } = body as {
      avatarDataUri?: string | null;
      imageUrl?: string;
      nick?: string | null;
    };

    if (
      avatarDataUri !== undefined &&
      avatarDataUri !== null &&
      !avatarDataUri.startsWith("data:image/")
    ) {
      return NextResponse.json(
        { error: "Invalid image format. Please upload a PNG, JPG, WEBP, or GIF." },
        { status: 400 }
      );
    }

    const profile = await updateBotGuildProfile(guildId, {
      avatarDataUri,
      imageUrl: imageUrl?.trim() || undefined,
      nick,
    });

    await prisma.auditLog.create({
      data: {
        guildId,
        userId: auth.context!.user.id,
        action: "UPDATE_BOT_PROFILE",
        details: JSON.stringify({
          avatarChanged: avatarDataUri !== undefined || Boolean(imageUrl),
          avatarReset: avatarDataUri === null,
          nick: profile.nick,
        }),
      },
    });

    return NextResponse.json({ success: true, profile });
  } catch (err: any) {
    console.error(`[API:BotProfile:PATCH] Error:`, err);
    return NextResponse.json(
      { error: err.message || "Failed to update bot server profile" },
      { status: 500 }
    );
  }
}
