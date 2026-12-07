import { AlertTriangle, PowerOff, X } from "lucide-react";
import { motion } from "motion/react";

interface Props {
  roomId?: string;
  isContributing: boolean;
  hasActiveJob: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ExitRoomModal({
  roomId,
  isContributing,
  hasActiveJob,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-room-title"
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
        className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#111114] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 id="exit-room-title" className="text-sm font-semibold text-zinc-100">
                Exit Compute Room?
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                {roomId ? `Room #${roomId}` : "Active session"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close exit confirmation"
            className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-zinc-300">
          Are you sure you want to exit{" "}
          <span className="font-mono font-medium text-white">
            {roomId ? `#${roomId}` : "this room"}
          </span>
          ?
          {isContributing && " Your local worker contribution will stop."}
          {hasActiveJob && " Any in-progress workspace job polling will disconnect."}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
          >
            Stay in Room
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
          >
            <PowerOff className="h-3.5 w-3.5" />
            <span>Yes, Exit Room</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
