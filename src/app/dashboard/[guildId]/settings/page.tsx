"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  Settings,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Bot,
  RotateCcw,
  Upload,
  Image as ImageIcon,
} from "lucide-react";

interface BotProfile {
  id: string;
  username: string;
  nick: string | null;
  guildAvatarUrl: string | null;
  globalAvatarUrl: string;
  displayAvatarUrl: string;
  hasCustomAvatar: boolean;
}

interface GuildDetails {
  guild: {
    id: string;
    name: string;
    icon: string | null;
    owner: boolean;
    botInstalled: boolean;
    inviteUrl: string;
  };
  config: {
    prefix: string;
    videoFixerEnabled: boolean;
  };
}

export default function ServerSettingsPage() {
  const params = useParams();
  const guildId = params.guildId as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [guild, setGuild] = useState<GuildDetails["guild"] | null>(null);
  const [prefix, setPrefix] = useState("!");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Per-Server Bot Logo (PFP) & Nickname state
  const [botProfile, setBotProfile] = useState<BotProfile | null>(null);
  const [botNick, setBotNick] = useState("");
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [avatarDataUri, setAvatarDataUri] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [guildRes, profileRes] = await Promise.all([
          fetch(`/api/guilds/${guildId}`),
          fetch(`/api/guilds/${guildId}/bot-profile`),
        ]);

        if (guildRes.ok) {
          const data: GuildDetails = await guildRes.json();
          setGuild(data.guild);
          setPrefix(data.config.prefix || "!");
        }

        if (profileRes.ok) {
          const pData = await profileRes.json();
          if (pData.profile) {
            setBotProfile(pData.profile);
            setBotNick(pData.profile.nick || "");
            setAvatarPreview(pData.profile.displayAvatarUrl);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [guildId]);

  function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP, or GIF).");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("Image file is too large (max 4 MB for Netlify serverless request). You can also paste an image URL.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (result) {
        setAvatarDataUri(result);
        setAvatarPreview(result);
        setAvatarUrlInput("");
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveBotProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setSuccess(null);

    try {
      const payload: Record<string, string | null | undefined> = {
        nick: botNick,
      };
      if (avatarDataUri) {
        payload.avatarDataUri = avatarDataUri;
      } else if (avatarUrlInput.trim()) {
        payload.imageUrl = avatarUrlInput.trim();
      }

      const res = await fetch(`/api/guilds/${guildId}/bot-profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update server bot profile");
      }

      setBotProfile(data.profile);
      setAvatarPreview(data.profile.displayAvatarUrl);
      setAvatarDataUri(null);
      setAvatarUrlInput("");
      setSuccess("Server-specific bot logo & nickname updated in Discord!");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error updating bot profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleResetBotAvatar() {
    setSavingProfile(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/guilds/${guildId}/bot-profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarDataUri: null }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset server bot logo");
      }

      setBotProfile(data.profile);
      setAvatarPreview(data.profile.displayAvatarUrl);
      setAvatarDataUri(null);
      setAvatarUrlInput("");
      setSuccess("Bot logo reset to Paradox's default global avatar for this server.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error resetting bot logo");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/guilds/${guildId}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefix }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update server settings");
      }

      setSuccess("Server settings saved successfully!");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error saving settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 space-y-6 flex justify-center py-20 text-discord-muted">
        <Loader2 className="w-8 h-8 animate-spin text-discord-blurple" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-discord-muted" />
          <span>General Server Settings</span>
        </h1>
        <p className="text-sm text-discord-muted mt-1">
          Manage general bot configuration and permission parameters for this Discord server.
        </p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 rounded-xl border border-discord-red/40 bg-discord-red/10 text-discord-red flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm">{success}</span>
        </div>
      )}

      {/* Prefix Form */}
      <form onSubmit={handleSave} className="p-6 rounded-2xl bg-discord-card border border-white/5 space-y-6">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Command Prefix
          </label>
          <div className="max-w-xs">
            <input
              type="text"
              maxLength={5}
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-discord-dark border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-discord-blurple"
            />
          </div>
          <p className="text-xs text-discord-muted">
            The character prefix used for text commands in this server (e.g. <code>!</code>, <code>?</code>).
          </p>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-discord-blurple hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold text-sm transition flex items-center gap-2 shadow-md shadow-discord-blurple/20"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Server-Specific Bot Logo (PFP) & Nickname */}
      <form onSubmit={handleSaveBotProfile} className="p-6 rounded-2xl bg-discord-card border border-white/5 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <Bot className="w-5 h-5 text-discord-blurple" />
              <span>Server-Specific Bot Logo (PFP) &amp; Nickname</span>
            </div>
            <p className="text-xs text-discord-muted mt-1">
              Customize Paradox&apos;s profile picture and nickname just for <strong>{guild?.name || "this server"}</strong> without affecting other servers.
            </p>
          </div>
          {botProfile && (
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                botProfile.hasCustomAvatar
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : "bg-white/5 text-discord-muted border-white/10"
              }`}
            >
              {botProfile.hasCustomAvatar ? "Custom Server Logo" : "Default Global Logo"}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-discord-dark border border-white/10 flex-shrink-0 flex items-center justify-center">
            {avatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarPreview} alt="Bot Server Logo" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-8 h-8 text-discord-muted" />
            )}
          </div>

          <div className="flex-1 space-y-3 w-full">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleAvatarFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-discord-dark hover:bg-white/5 border border-white/10 text-white font-medium text-xs transition inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4 text-discord-blurple" />
                <span>Upload New Logo (PNG, JPG, GIF)</span>
              </button>

              {botProfile?.hasCustomAvatar && (
                <button
                  type="button"
                  onClick={handleResetBotAvatar}
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-xl bg-discord-red/10 hover:bg-discord-red/20 border border-discord-red/30 text-discord-red font-medium text-xs transition inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Default Logo</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                  Or Paste Logo Image / GIF URL
                </label>
                <input
                  type="url"
                  value={avatarUrlInput}
                  onChange={(e) => {
                    setAvatarUrlInput(e.target.value);
                    if (e.target.value.trim()) {
                      setAvatarDataUri(null);
                      setAvatarPreview(e.target.value.trim());
                    }
                  }}
                  placeholder="https://example.com/logo.png"
                  className="w-full px-3.5 py-2 rounded-xl bg-discord-dark border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-discord-blurple"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                  Server Nickname (Optional)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={botNick}
                  onChange={(e) => setBotNick(e.target.value)}
                  placeholder={botProfile?.username || "Paradox"}
                  className="w-full px-3.5 py-2 rounded-xl bg-discord-dark border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-discord-blurple"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={savingProfile || !botProfile}
            className="px-6 py-2.5 rounded-xl bg-discord-blurple hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold text-sm transition flex items-center gap-2 shadow-md shadow-discord-blurple/20"
          >
            {savingProfile ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Updating Discord Profile...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Server Logo &amp; Nickname</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Bot Permission & Health Information */}
      <div className="p-6 rounded-2xl bg-discord-card border border-white/5 space-y-4">
        <div className="flex items-center gap-2 text-white font-bold text-base">
          <ShieldCheck className="w-5 h-5 text-discord-blurple" />
          <span>Bot Installation & Permissions</span>
        </div>

        <p className="text-xs text-discord-muted leading-relaxed">
          The bot requires permissions to assign roles, read channel message history, and send rich embeds. If the bot
          is experiencing permission errors, you can re-authorize it using the invite link below:
        </p>

        {guild?.inviteUrl && (
          <div className="pt-2">
            <a
              href={guild.inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-discord-dark hover:bg-white/5 border border-white/10 text-white font-medium text-xs transition"
            >
              <span>Re-Authorize Bot Permissions</span>
              <ExternalLink className="w-4 h-4 text-discord-muted" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
