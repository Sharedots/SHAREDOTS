import {
  Activity,
  Code2,
  Copy,
  Check,
  Network,
  Pause,
  Play,
  PowerOff,
  RefreshCw,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import appIcon from "../assets/sharedots-icon.png";

export type DesktopTab = "workspace" | "mesh" | "telemetry";

interface Props {
  activeTab: DesktopTab;
  onChangeTab: (tab: DesktopTab) => void;
  isRunning: boolean;
  isPaused: boolean;
  roomId?: string;
  coordinatorUrl?: string;
  inviteCode?: string;
  coordinatorOnline: boolean | null;
  onTogglePause: () => void;
  onDisconnect: () => void;
  onOpenSwitchRoom: () => void;
  onCopyInvite?: () => void;
}

const TABS: Array<{ id: DesktopTab; label: string; icon: typeof Code2 }> = [
  { id: "workspace", label: "Workspace", icon: Code2 },
  { id: "mesh", label: "Mesh & Node", icon: Network },
  { id: "telemetry", label: "Telemetry", icon: Activity },
];

export function StatusHeader({
  activeTab,
  onChangeTab,
  isRunning,
  isPaused,
  roomId,
  coordinatorUrl,
  inviteCode,
  coordinatorOnline,
  onTogglePause,
  onDisconnect,
  onOpenSwitchRoom,
  onCopyInvite,
}: Props) {
  const [copied, setCopied] = useState(false);

  let badgeClass = "border-zinc-700/80 bg-zinc-900/90 text-zinc-400";
  let dotClass = "bg-zinc-500";
  let statusLabel = "STANDBY";

  if (isRunning) {
    if (isPaused) {
      badgeClass = "border-amber-500/30 bg-amber-500/10 text-amber-300";
      dotClass = "bg-amber-400";
      statusLabel = "PAUSED";
    } else {
      badgeClass = "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
      dotClass = "bg-emerald-400";
      statusLabel = "CONTRIBUTING";
    }
  } else if (roomId && coordinatorOnline === false) {
    badgeClass = "border-rose-500/30 bg-rose-500/10 text-rose-300";
    dotClass = "bg-rose-400";
    statusLabel = "SERVER OFFLINE";
  } else if (roomId) {
    badgeClass = "border-[#CF9FFF]/30 bg-[#CF9FFF]/10 text-[#E9D5FF]";
    dotClass = "bg-[#CF9FFF]";
    statusLabel = "ROOM READY";
  }

  const handleCopy = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      onCopyInvite?.();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable in restricted environments
    }
  };

  const isConnected = Boolean(roomId && coordinatorOnline !== false);
  const isOffline = Boolean(roomId && coordinatorOnline === false);

  const headerBorderClass = isConnected
    ? "border-emerald-500/25 bg-[#090F0D]/90"
    : isOffline
      ? "border-rose-500/25 bg-[#100B0D]/90"
      : "border-white/[0.08] bg-[#0B0B0E]/95";

  const topBarClass = isConnected
    ? "bg-gradient-to-r from-emerald-400/80 via-teal-300 to-emerald-400/80"
    : isOffline
      ? "bg-gradient-to-r from-rose-500/70 via-amber-400/70 to-rose-500/70"
      : "bg-gradient-to-r from-transparent via-[#CF9FFF]/40 to-transparent";

  return (
    <header className={`relative border-b backdrop-blur-md transition-colors duration-300 ${headerBorderClass}`}>
      <div className={`h-[2px] w-full transition-all duration-500 ${topBarClass}`} />
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-3">
        {/* Brand + Room Summary */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative">
            <img
              src={appIcon}
              alt="Sharedots"
              className={`h-8 w-8 rounded-lg border object-cover shadow-sm transition-colors duration-300 ${
                isConnected
                  ? "border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                  : "border-white/10"
              }`}
            />
            {isConnected && (
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090F0D] bg-emerald-400"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                Sharedots Desktop
              </h1>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                v0.1.0
              </span>
              {isConnected && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                  LIVE MESH
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 truncate font-mono text-[11px] text-zinc-500">
              <span className={`truncate ${isConnected ? "text-emerald-200/80" : ""}`}>
                {roomId
                  ? `Room #${roomId}${coordinatorUrl ? ` · ${coordinatorUrl.replace(/^https?:\/\//, "")}` : ""}`
                  : "Standalone Workspace · Ready to create or join a room"}
              </span>
              {inviteCode && (
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy sd_join_ invite code"
                  className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-300 hover:border-emerald-400/40 hover:text-white"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {copied ? (
                      <motion.span
                        key="copied"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.14 }}
                        className="inline-flex items-center gap-1 text-emerald-300"
                      >
                        <Check className="h-2.5 w-2.5 text-emerald-400" />
                        <span>Copied</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="invite"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.14 }}
                        className="inline-flex items-center gap-1"
                      >
                        <Copy className="h-2.5 w-2.5 text-[#CF9FFF]" />
                        <span>Invite</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center Segmented Tab Switcher with Motion layoutId */}
        <nav
          aria-label="Primary Views"
          className="flex items-center rounded-xl border border-white/[0.08] bg-[#09090B]/90 p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
                  active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="active-desktop-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
                      isConnected
                        ? "border-emerald-400/25 bg-emerald-500/15"
                        : "border-white/[0.08] bg-white/[0.09]"
                    }`}
                  />
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 transition-colors ${
                    active
                      ? isConnected
                        ? "text-emerald-300"
                        : "text-[#CF9FFF]"
                      : "text-zinc-500"
                  }`}
                />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tracking-wide transition-colors duration-200 ${badgeClass}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${dotClass} ${
                (isRunning && !isPaused) || isConnected ? "animate-pulse" : ""
              }`}
            />
            {statusLabel}
          </span>

          {(isRunning || roomId) && (
            <>
              {isRunning && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 hover:border-white/20 hover:bg-white/[0.08]"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3 w-3 text-[#CF9FFF]" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3 text-amber-300" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSwitchRoom}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.04] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
                title="Switch Compute Room"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/20"
                title="Disconnect from Room"
              >
                <PowerOff className="h-3 w-3" />
                <span>Leave</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
