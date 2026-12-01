"use client";

import React, { useState } from "react";
import { Smile, ChevronDown, RefreshCw, Search } from "lucide-react";

export interface GuildEmojiItem {
  id: string;
  name: string;
  animated: boolean;
  url: string;
  tag: string;
}

const STANDARD_EMOJIS = [
  "⭐", "🔥", "💎", "🎮", "🎨", "🎵", "🎬", "🛡️",
  "👑", "🚀", "⚡", "🌈", "❤️", "💜", "💙", "💚",
  "🎉", "🔔", "📢", "💬", "✅", "🌙", "☀️", "🌸",
];

export function renderEmojiVisual(value: string, sizeClass = "w-5 h-5") {
  const trimmed = (value || "").trim();
  const customMatch = trimmed.match(/^<(a?):([a-zA-Z0-9_]+):([0-9]+)>$/);
  if (customMatch) {
    const ext = customMatch[1] === "a" ? "gif" : "png";
    const id = customMatch[3];
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`https://cdn.discordapp.com/emojis/${id}.${ext}?size=64`}
        alt={customMatch[2]}
        className={`${sizeClass} object-contain inline-block`}
      />
    );
  }

  const nameIdMatch = trimmed.match(/^([a-zA-Z0-9_]+):([0-9]+)$/);
  if (nameIdMatch) {
    const id = nameIdMatch[2];
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`https://cdn.discordapp.com/emojis/${id}.png?size=64`}
        alt={nameIdMatch[1]}
        className={`${sizeClass} object-contain inline-block`}
      />
    );
  }

  return <span className="text-base leading-none">{trimmed || "⭐"}</span>;
}

interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  guildEmojis: GuildEmojiItem[];
  onRefreshEmojis?: () => void;
  refreshing?: boolean;
  compact?: boolean;
}

export function EmojiPicker({
  value,
  onChange,
  guildEmojis,
  onRefreshEmojis,
  refreshing = false,
  compact = false,
}: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filteredGuildEmojis = guildEmojis.filter((e) => {
    if (!query.trim()) return true;
    return e.name.toLowerCase().includes(query.toLowerCase()) || e.id.includes(query);
  });

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex items-center justify-between gap-2 rounded-xl bg-discord-dark border border-white/10 hover:border-white/20 text-white transition cursor-pointer ${
            compact ? "px-2.5 py-2 w-full" : "px-3 py-2.5 w-full"
          }`}
          title="Pick a Server Custom Emoji or Standard Emoji"
        >
          <div className="flex items-center gap-2 truncate">
            {renderEmojiVisual(value, "w-5 h-5")}
            {!compact && (
              <span className="text-xs text-zinc-300 truncate font-mono">
                {value.startsWith("<") ? value.split(":")[1] : value || "Select"}
              </span>
            )}
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-zinc-400 flex-shrink-0 transition-transform ${
              isOpen ? "rotate-180 text-discord-blurple" : ""
            }`}
          />
        </button>
      </div>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 sm:left-0 top-full mt-1.5 z-50 w-72 sm:w-80 p-3 rounded-xl bg-[#181922] border border-white/15 shadow-2xl space-y-3">
            {/* Search & Refresh */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search server emojis..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-discord-dark border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-discord-blurple"
                />
              </div>
              {onRefreshEmojis && (
                <button
                  type="button"
                  onClick={onRefreshEmojis}
                  disabled={refreshing}
                  title="Refresh server custom emojis"
                  className="p-1.5 rounded-lg bg-discord-dark border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-discord-blurple" : ""}`} />
                </button>
              )}
            </div>

            {/* Direct Input */}
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1 block">
                Or type/paste any emoji or &lt;:name:id&gt;
              </label>
              <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="⭐ or <:custom:123456789>"
                className="w-full px-2.5 py-1.5 rounded-lg bg-discord-dark border border-white/10 text-xs text-white focus:outline-none focus:border-discord-blurple"
              />
            </div>

            {/* Server Custom Emojis */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <span>Server Custom Emojis ({filteredGuildEmojis.length})</span>
              </div>

              {filteredGuildEmojis.length === 0 ? (
                <p className="text-[11px] text-zinc-500 py-2 text-center bg-discord-dark/50 rounded-lg border border-white/5">
                  {guildEmojis.length === 0
                    ? "No custom emojis found in this server."
                    : "No matching custom emojis."}
                </p>
              ) : (
                <div className="grid grid-cols-7 gap-1 max-h-36 overflow-y-auto p-1 bg-discord-dark/60 rounded-lg border border-white/5">
                  {filteredGuildEmojis.map((emoji) => (
                    <button
                      key={emoji.id}
                      type="button"
                      title={`:${emoji.name}:`}
                      onClick={() => {
                        onChange(emoji.tag);
                        setIsOpen(false);
                      }}
                      className={`p-1.5 rounded-lg hover:bg-white/10 transition flex items-center justify-center ${
                        value === emoji.tag ? "bg-discord-blurple/30 ring-1 ring-discord-blurple" : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={emoji.url} alt={emoji.name} className="w-5 h-5 object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Standard Unicode Emojis */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block">
                Standard Emojis
              </span>
              <div className="grid grid-cols-8 gap-1">
                {STANDARD_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      onChange(em);
                      setIsOpen(false);
                    }}
                    className={`p-1 rounded-lg hover:bg-white/10 text-base leading-none transition ${
                      value === em ? "bg-discord-blurple/30 ring-1 ring-discord-blurple" : ""
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
