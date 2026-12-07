import { decodeInviteCode } from "@sharedots/protocol/invite";
import {
  ArrowRight,
  Check,
  Copy,
  Link2,
  PlusCircle,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import React, { useState } from "react";
import type { CoordinatorHealth } from "../services/coordinator";

interface Props {
  isRunning: boolean;
  roomId?: string;
  coordinatorUrl?: string;
  inviteCode?: string;
  coordinatorHealth: CoordinatorHealth | null;
  isModal?: boolean;
  onClose?: () => void;
  onJoin: (inviteCodeOrUrl: string) => Promise<void>;
  onCreateRoom?: (coordinatorUrl: string, roomName: string, alsoContribute: boolean) => Promise<void>;
  onCheckHealth?: (coordinatorUrl: string) => Promise<void>;
  onExitRoom?: () => void;
}

export function JoinModal({
  isRunning,
  roomId,
  coordinatorUrl,
  inviteCode,
  coordinatorHealth,
  isModal = false,
  onClose,
  onJoin,
  onCreateRoom,
  onCheckHealth,
  onExitRoom,
}: Props) {
  const [mode, setMode] = useState<"join" | "create">("join");
  const [inputVal, setInputVal] = useState("");
  const [createCoordUrl, setCreateCoordUrl] = useState(
    coordinatorUrl || "http://127.0.0.1:4000",
  );
  const [roomName, setRoomName] = useState("desktop-mesh");
  const [alsoContribute, setAlsoContribute] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const decoded = decodeInviteCode(inputVal);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onJoin(inputVal.trim());
      setInputVal("");
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateRoom || !createCoordUrl.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onCreateRoom(createCoordUrl.trim(), roomName.trim() || "desktop-mesh", alsoContribute);
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const formContent = (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
            <Link2 className="h-3.5 w-3.5 text-[#CF9FFF]" />
            {isModal ? "Switch Compute Room" : "Room Hub & Connection"}
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Create a room with an <code className="text-zinc-300">sd_join_</code> invite code or join an existing mesh
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isModal && onCreateRoom && (
            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#09090B] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setMode("join");
                  setError(null);
                }}
                className={`relative rounded-md px-2.5 py-1 font-medium transition-colors ${
                  mode === "join" ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {mode === "join" && (
                  <motion.span
                    layoutId="room-hub-mode"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-white/[0.1]"
                  />
                )}
                <span className="relative z-10">Join</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("create");
                  setError(null);
                }}
                className={`relative rounded-md px-2.5 py-1 font-medium transition-colors ${
                  mode === "create" ? "text-[#E9D5FF]" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {mode === "create" && (
                  <motion.span
                    layoutId="room-hub-mode"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#CF9FFF]/20"
                  />
                )}
                <span className="relative z-10">Create Room</span>
              </button>
            </div>
          )}

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {!isModal && roomId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs animate-fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate font-mono text-zinc-200">
              Active Room <span className="text-emerald-300">#{roomId}</span>
              {isRunning ? " · Worker contributing" : " · Client mode"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {coordinatorHealth && (
              <span
                className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                  coordinatorHealth.online ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {coordinatorHealth.online ? (
                  <>
                    <Wifi className="h-3 w-3" /> {coordinatorHealth.latencyMs}ms
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3" /> Server offline
                  </>
                )}
              </span>
            )}
            {inviteCode && (
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200 hover:bg-emerald-500/20"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "Copied!" : "Copy Invite"}</span>
              </button>
            )}
            {onExitRoom && (
              <button
                type="button"
                onClick={onExitRoom}
                className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-200 hover:bg-rose-500/20"
              >
                <span>Exit Room</span>
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "create" && !isModal && onCreateRoom ? (
        <form onSubmit={handleCreateSubmit} className="space-y-3 animate-fade-in">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] text-zinc-500">
                Coordinator URL
              </label>
              <input
                type="text"
                value={createCoordUrl}
                onChange={(e) => setCreateCoordUrl(e.target.value)}
                placeholder="http://127.0.0.1:4000"
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-[#CF9FFF]/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] text-zinc-500">
                Room Name
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="desktop-mesh"
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-[#CF9FFF]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label className="flex cursor-pointer items-center gap-2 text-zinc-300">
              <input
                type="checkbox"
                checked={alsoContribute}
                onChange={(e) => setAlsoContribute(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#CF9FFF]"
              />
              <span>Also join this machine as a worker node</span>
            </label>

            {onCheckHealth && (
              <button
                type="button"
                onClick={() => onCheckHealth(createCoordUrl)}
                className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
              >
                Ping Server
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !createCoordUrl.trim()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#CF9FFF] px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#E9D5FF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{isSubmitting ? "Creating Room..." : "Create Room & Generate Invite"}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleJoinSubmit} className="space-y-3 animate-fade-in">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="sd_join_eyJjIjoiaHR0cDovLzEyNy4wLjAuMTo0MDAwIi..."
              className="flex-1 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-[#CF9FFF]/60 focus:outline-none"
              autoFocus={isModal}
            />
            <button
              type="submit"
              disabled={isSubmitting || !inputVal.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#CF9FFF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{isSubmitting ? "Joining..." : isRunning ? "Switch" : "Connect"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500">Quick target:</span>
              <button
                type="button"
                onClick={() => setInputVal("http://127.0.0.1:4000")}
                className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
              >
                Local :4000
              </button>
              <button
                type="button"
                onClick={() => setInputVal("https://sharedots.onrender.com")}
                className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
              >
                Hosted Render
              </button>
            </div>
            <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
              <Terminal className="h-3 w-3" /> sharedots up
            </span>
          </div>

          {decoded && (
            <div className="rounded-lg border border-[#CF9FFF]/30 bg-[#CF9FFF]/[0.07] px-3 py-2 text-[11px] animate-fade-in">
              <div className="flex items-center gap-1.5 font-medium text-[#E9D5FF]">
                <Check className="h-3.5 w-3.5" />
                Verified Invite Payload
              </div>
              <div className="mt-1 grid grid-cols-2 gap-2 font-mono text-[10px] text-zinc-300">
                <div className="truncate">
                  Coord: <span className="text-white">{decoded.coordinatorUrl}</span>
                </div>
                <div className="truncate">
                  Room: <span className="text-white">{decoded.roomId}</span>
                </div>
              </div>
            </div>
          )}
        </form>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 animate-fade-in">
          {error}
        </div>
      )}
    </div>
  );

  const isRoomConnected = Boolean(roomId && coordinatorHealth?.online !== false);

  if (!isModal) {
    return (
      <section
        className={`rounded-xl border bg-[#111114] p-5 transition-colors duration-300 ${
          isRoomConnected ? "border-emerald-500/20" : "border-white/[0.08]"
        }`}
      >
        {formContent}
      </section>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#111114] p-5 shadow-2xl"
      >
        {formContent}
      </motion.div>
    </motion.div>
  );
}
