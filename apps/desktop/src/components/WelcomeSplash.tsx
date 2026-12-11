import { decodeInviteCode } from "@sharedots/protocol/invite";
import { ArrowRight, Check, Wifi } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useState } from "react";
import appIcon from "../assets/sharedots-icon.png";

interface Props {
  skipSplash?: boolean;
  onJoin: (inviteCodeOrUrl: string) => Promise<void>;
  onCreateRoom: (coordinatorUrl: string, roomName: string, alsoContribute: boolean) => Promise<void>;
  onCheckHealth: (coordinatorUrl: string) => Promise<void>;
  onEnterStandalone: () => void;
}

export function WelcomeSplash({
  skipSplash = false,
  onJoin,
  onCreateRoom,
  onCheckHealth,
  onEnterStandalone,
}: Props) {
  const [phase, setPhase] = useState<"loading" | "ready">(skipSplash ? "ready" : "loading");
  const [selectedAction, setSelectedAction] = useState<"join" | "create" | null>(null);

  // Join state
  const [inviteInput, setInviteInput] = useState("");
  // Create state
  const [coordUrl, setCoordUrl] = useState("http://127.0.0.1:4000");
  const [roomName, setRoomName] = useState("desktop-mesh");
  const [alsoContribute, setAlsoContribute] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (skipSplash) {
      setPhase("ready");
      return;
    }
    const timer = setTimeout(() => setPhase("ready"), 820);
    return () => clearTimeout(timer);
  }, [skipSplash]);

  const decoded = decodeInviteCode(inviteInput);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onJoin(inviteInput.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coordUrl.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onCreateRoom(coordUrl.trim(), roomName.trim() || "desktop-mesh", alsoContribute);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-y-auto bg-[#09090B] px-5 py-8 text-zinc-100">
      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_20%,rgba(207,159,255,0.12),transparent_70%)]"
      />

      {phase === "loading" ? (
        <motion.div
          key="loader"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center gap-5"
        >
          <div className="relative flex items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.14, 1], opacity: [0.3, 0.65, 0.3] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -inset-8 rounded-[3rem] border border-[#CF9FFF]/35 bg-[#CF9FFF]/12 blur-xl"
            />
            <motion.img
              layoutId="sharedots-brand-logo"
              src={appIcon}
              alt="Sharedots"
              transition={{ type: "spring", stiffness: 240, damping: 24 }}
              className="relative h-44 w-44 rounded-[2.5rem] border border-white/15 object-cover shadow-[0_0_60px_rgba(207,159,255,0.22)]"
            />
          </div>

          <div className="mt-2 flex flex-col items-center gap-2.5">
            <span className="text-lg font-semibold tracking-tight text-zinc-100">
              Sharedots
            </span>
            <div className="h-1 w-48 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                style={{ originX: 0 }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#A855F7] via-[#CF9FFF] to-emerald-400"
              />
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="launcher"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 flex w-full max-w-xl flex-col items-center"
        >
          {/* Shrunk logo at the top */}
          <div className="mb-6 flex flex-col items-center text-center">
            <motion.img
              layoutId="sharedots-brand-logo"
              src={appIcon}
              alt="Sharedots"
              transition={{ type: "spring", stiffness: 240, damping: 24 }}
              className="mb-3 h-14 w-14 rounded-2xl border border-white/15 object-cover shadow-[0_0_24px_rgba(207,159,255,0.18)]"
            />
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
                Sharedots
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                Join or create a compute room.
              </p>
            </motion.div>
          </div>

          {/* Primary Two-Button Choice: Join Room or Create Room */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedAction("join");
                setError(null);
              }}
              aria-pressed={selectedAction === "join"}
              className={`group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all ${
                selectedAction === "join"
                  ? "border-emerald-400/50 bg-emerald-500/[0.09] shadow-[0_0_24px_rgba(16,185,129,0.15)]"
                  : "border-white/[0.09] bg-[#111114] hover:border-white/20 hover:bg-[#151519]"
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-100">Join Room</div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  Invite code or URL
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAction("create");
                setError(null);
              }}
              aria-pressed={selectedAction === "create"}
              className={`group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all ${
                selectedAction === "create"
                  ? "border-[#CF9FFF]/50 bg-[#CF9FFF]/[0.1] shadow-[0_0_24px_rgba(207,159,255,0.16)]"
                  : "border-white/[0.09] bg-[#111114] hover:border-white/20 hover:bg-[#151519]"
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-100">Create Room</div>
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  New room & invite
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#CF9FFF]" />
            </button>
          </motion.div>

          {/* Expanded Action Form */}
          <AnimatePresence mode="wait">
            {selectedAction === "join" && (
              <motion.form
                key="join-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleJoinSubmit}
                className="mt-4 w-full space-y-3 rounded-2xl border border-white/[0.09] bg-[#111114] p-4"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    placeholder="Paste sd_join_... invite code or coordinator URL"
                    autoFocus
                    className="flex-1 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-emerald-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting || !inviteInput.trim()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-300 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:from-emerald-300 hover:to-teal-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>{isSubmitting ? "Connecting..." : "Connect"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-zinc-500">Quick target:</span>
                  <button
                    type="button"
                    onClick={() => setInviteInput("http://127.0.0.1:4000")}
                    className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
                  >
                    Local :4000
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteInput("https://sharedots.onrender.com")}
                    className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
                  >
                    Hosted Render
                  </button>
                </div>

                {decoded && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.07] px-3 py-2 text-[11px]">
                    <div className="flex items-center gap-1.5 font-medium text-emerald-300">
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
              </motion.form>
            )}

            {selectedAction === "create" && (
              <motion.form
                key="create-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={handleCreateSubmit}
                className="mt-4 w-full space-y-3 rounded-2xl border border-white/[0.09] bg-[#111114] p-4"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-zinc-500">
                      Coordinator URL
                    </label>
                    <input
                      type="text"
                      value={coordUrl}
                      onChange={(e) => setCoordUrl(e.target.value)}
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

                  <button
                    type="button"
                    onClick={() => onCheckHealth(coordUrl)}
                    className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
                  >
                    <Wifi className="h-3 w-3" /> Ping Server
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !coordUrl.trim()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#CF9FFF] px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#E9D5FF] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>{isSubmitting ? "Creating..." : "Create & Enter"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300"
            >
              {error}
            </motion.div>
          )}

          {/* Secondary standalone entry */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22, duration: 0.25 }}
            className="mt-6"
          >
            <button
              type="button"
              onClick={onEnterStandalone}
              className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-1.5 text-[11px] font-medium text-zinc-400 hover:border-white/15 hover:bg-white/[0.05] hover:text-zinc-200"
            >
              Open Workspace
            </button>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
