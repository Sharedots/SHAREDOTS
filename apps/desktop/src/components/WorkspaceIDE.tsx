import {
  AlertTriangle,
  Code2,
  Cpu,
  Database,
  FileCode2,
  Layers,
  Paperclip,
  Play,
  RotateCcw,
  Square,
  Terminal,
  WifiOff,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import React, { useMemo, useRef, useState } from "react";
import {
  formatBytes,
  type AttachedDatasetFile,
  type JobLogEntry,
  type JobStatusDetail,
} from "../services/coordinator";
import { WORKSPACE_PRESETS, type WorkspacePreset } from "../services/presets";

interface Props {
  roomId?: string;
  coordinatorUrl?: string;
  coordinatorOnline: boolean | null;
  activeJob: JobStatusDetail | null;
  jobLogs: JobLogEntry[];
  isSubmitting: boolean;
  onRunJob: (params: {
    filename: string;
    code: string;
    runtime: "python" | "wasm";
    partitions: number;
    datasets?: AttachedDatasetFile[];
  }) => Promise<void>;
  onCancelJob: () => Promise<void>;
  onOpenMeshTab: () => void;
}

export function WorkspaceIDE({
  roomId,
  coordinatorUrl,
  coordinatorOnline,
  activeJob,
  jobLogs,
  isSubmitting,
  onRunJob,
  onCancelJob,
  onOpenMeshTab,
}: Props) {
  const defaultPreset = WORKSPACE_PRESETS[0]!;
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [filename, setFilename] = useState<string>(defaultPreset.filename);
  const [runtime, setRuntime] = useState<"python" | "wasm">(defaultPreset.runtime);
  const [partitions, setPartitions] = useState<number>(defaultPreset.defaultPartitions);
  const [code, setCode] = useState<string>(defaultPreset.code);
  const [datasets, setDatasets] = useState<AttachedDatasetFile[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lineCount = useMemo(() => Math.max(1, code.split("\n").length), [code]);
  const totalDatasetBytes = useMemo(
    () => datasets.reduce((sum, ds) => sum + ds.sizeBytes, 0),
    [datasets],
  );

  const attachFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const loaded = await Promise.all(
      incoming.map(async (file) => {
        const buf = await file.arrayBuffer();
        return {
          name: file.name,
          sizeBytes: file.size,
          bytes: new Uint8Array(buf),
        } satisfies AttachedDatasetFile;
      }),
    );
    setDatasets((prev) => {
      const byName = new Map(prev.map((d) => [d.name, d]));
      for (const item of loaded) {
        byName.set(item.name, item);
      }
      return Array.from(byName.values());
    });
  };

  const handleRemoveDataset = (name: string) => {
    setDatasets((prev) => prev.filter((d) => d.name !== name));
  };

  const handleSelectPreset = (preset: WorkspacePreset) => {
    setSelectedPresetId(preset.id);
    setFilename(preset.filename);
    setRuntime(preset.runtime);
    setPartitions(preset.defaultPartitions);
    setCode(preset.code);
    setRunError(null);
  };

  const handleReset = () => {
    const preset = WORKSPACE_PRESETS.find((p) => p.id === selectedPresetId) ?? defaultPreset;
    handleSelectPreset(preset);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}    ${code.slice(end)}`;
      setCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  const handleRun = async () => {
    setRunError(null);
    try {
      await onRunJob({ filename, code, runtime, partitions, datasets });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    }
  };

  const isJobActive =
    activeJob !== null &&
    !["completed", "failed", "cancelled"].includes(activeJob.status.toLowerCase());

  const progressPct =
    activeJob && activeJob.totalTasks > 0
      ? Math.round((activeJob.completedTasks / activeJob.totalTasks) * 100)
      : 0;

  const isRoomConnected = Boolean(roomId && coordinatorOnline !== false);
  const panelBorderClass = isRoomConnected
    ? "border-emerald-500/20"
    : "border-white/[0.08]";

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Top IDE Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-[#111114]/95 px-4 py-2.5 transition-colors duration-300 ${panelBorderClass}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 mr-1">
            <Code2
              className={`h-3.5 w-3.5 transition-colors duration-300 ${
                isRoomConnected ? "text-emerald-400" : "text-[#CF9FFF]"
              }`}
            />
            Workspace
          </span>

          <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#09090B] p-0.5">
            {WORKSPACE_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? isRoomConnected
                        ? "text-emerald-200"
                        : "text-[#E9D5FF]"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ide-preset-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className={`absolute inset-0 rounded-md border ${
                        isRoomConnected
                          ? "border-emerald-500/35 bg-emerald-500/15"
                          : "border-[#CF9FFF]/30 bg-[#CF9FFF]/15"
                      }`}
                    />
                  )}
                  <span className="relative z-10">{preset.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-1">
            <FileCode2 className="h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              aria-label="Script filename"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="w-32 bg-transparent font-mono text-xs text-zinc-200 focus:outline-none"
            />
          </div>

          <select
            aria-label="Target runtime"
            value={runtime}
            onChange={(e) => setRuntime(e.target.value as "python" | "wasm")}
            className="rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-1 font-mono text-xs text-zinc-300 focus:border-[#CF9FFF]/50 focus:outline-none"
          >
            <option value="python">python</option>
            <option value="wasm">wasm</option>
          </select>

          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#09090B] px-2.5 py-1 text-xs">
            <Layers className="h-3 w-3 text-zinc-500" />
            <span className="text-zinc-500">Shards</span>
            <input
              type="number"
              aria-label="Partitions"
              min={1}
              max={16}
              value={partitions}
              onChange={(e) => setPartitions(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
              className="w-10 bg-transparent text-center font-mono text-zinc-100 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset script to preset"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {isJobActive ? (
            <button
              type="button"
              onClick={onCancelJob}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Cancel</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting || !code.trim()}
              onClick={handleRun}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                isRoomConnected
                  ? "bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_18px_rgba(16,185,129,0.28)] hover:from-emerald-300 hover:to-teal-200"
                  : "bg-[#CF9FFF] shadow-sm hover:bg-[#E9D5FF]"
              }`}
            >
              <Play className="h-3 w-3 fill-current" />
              <span>{isSubmitting ? "Dispatching..." : "Run on Room"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Offline / No-Room Notice */}
      <AnimatePresence>
        {(!roomId || coordinatorOnline === false) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-2 text-xs"
          >
            <div className="flex items-center gap-2 text-amber-200">
              {coordinatorOnline === false ? (
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              )}
              <span>
                {coordinatorOnline === false
                  ? `Coordinator at ${coordinatorUrl || "server"} is offline. You can still edit scripts locally.`
                  : "No compute room selected yet — create or join a room to dispatch jobs across workers."}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenMeshTab}
              className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-medium text-amber-200 hover:bg-amber-400/20"
            >
              Open Mesh & Node
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Split Editor + Execution Console */}
      <div className="grid flex-1 min-h-0 grid-cols-1 gap-3 md:grid-cols-12">
        {/* Code Editor */}
        <section
          className={`flex flex-col overflow-hidden rounded-xl border bg-[#111114] transition-colors duration-300 md:col-span-7 ${panelBorderClass}`}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0B0B0E] px-3.5 py-2 text-[11px] text-zinc-400">
            <span className="font-mono text-zinc-300">{filename}</span>
            <span className="font-mono text-zinc-500">
              {lineCount} lines · {code.length} chars
            </span>
          </div>
          <div className="flex flex-1 min-h-[260px] overflow-hidden bg-[#09090B]">
            <div
              aria-hidden="true"
              className="select-none border-r border-white/[0.05] bg-[#0B0B0E]/60 px-2.5 py-3 text-right font-mono text-[11px] leading-5 text-zinc-600"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              aria-label="Workspace code editor"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              className="sd-code flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-5 text-zinc-100 focus:outline-none"
            />
          </div>

          {/* Dataset & Asset Attachments */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFiles(true);
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFiles(false);
              if (e.dataTransfer?.files?.length) {
                void attachFiles(e.dataTransfer.files);
              }
            }}
            className={`border-t px-3.5 py-2 transition-colors ${
              isDraggingFiles
                ? "border-emerald-400/50 bg-emerald-500/[0.08]"
                : "border-white/[0.06] bg-[#0B0B0E]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <Database className="h-3.5 w-3.5 text-zinc-500" />
                <span>
                  Datasets & Assets
                  {datasets.length > 0 && (
                    <span className="ml-1.5 font-mono text-zinc-300">
                      ({datasets.length} · {formatBytes(totalDatasetBytes)} → inputs/)
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  aria-label="Attach dataset files"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void attachFiles(e.target.files);
                    }
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                {datasets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDatasets([])}
                    className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-200"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-white/20 hover:bg-white/[0.08]"
                >
                  <Paperclip className="h-3 w-3" />
                  <span>Attach Dataset</span>
                </button>
              </div>
            </div>

            {datasets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {datasets.map((ds) => (
                  <span
                    key={ds.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#111114] px-2 py-0.5 font-mono text-[10px] text-zinc-300"
                  >
                    <span className="max-w-[160px] truncate">{ds.name}</span>
                    <span className="text-zinc-500">{formatBytes(ds.sizeBytes)}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${ds.name}`}
                      onClick={() => handleRemoveDataset(ds.name)}
                      className="text-zinc-500 hover:text-rose-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Execution Output & Logs */}
        <section
          className={`flex flex-col overflow-hidden rounded-xl border bg-[#111114] transition-colors duration-300 md:col-span-5 ${panelBorderClass}`}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0B0B0E] px-3.5 py-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-200">
              <Terminal
                className={`h-3.5 w-3.5 transition-colors duration-300 ${
                  isRoomConnected ? "text-emerald-400" : "text-[#CF9FFF]"
                }`}
              />
              Room Output
            </span>
            {activeJob && (
              <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                {activeJob.status.toUpperCase()}
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
            <AnimatePresence>
              {activeJob && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-1.5 rounded-lg border border-white/[0.07] bg-[#09090B] p-3"
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="truncate text-zinc-300">{activeJob.name}</span>
                    <span className={isRoomConnected ? "text-emerald-300" : "text-[#CF9FFF]"}>
                      {activeJob.completedTasks}/{activeJob.totalTasks} tasks ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${
                        isRoomConnected
                          ? "bg-gradient-to-r from-emerald-500 to-teal-300"
                          : "bg-gradient-to-r from-[#A855F7] to-[#CF9FFF]"
                      }`}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {runError && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  {runError}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="sd-selectable flex-1 space-y-1.5 rounded-lg border border-white/[0.06] bg-[#09090B] p-3 font-mono text-[11px] min-h-[160px] overflow-y-auto">
              {jobLogs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center text-zinc-600">
                  <Cpu className="h-5 w-5 text-zinc-700" />
                  <p>
                    {roomId
                      ? "Hit Run on Room to partition and execute across connected workers."
                      : "Connect or create a room in Mesh & Node to run distributed jobs."}
                  </p>
                </div>
              ) : (
                jobLogs.map((entry, idx) => (
                  <div key={idx} className="leading-relaxed text-zinc-300">
                    {entry.workerId && (
                      <span className={`mr-1.5 ${isRoomConnected ? "text-emerald-300" : "text-[#CF9FFF]"}`}>
                        [{entry.workerId.slice(0, 8)}]
                      </span>
                    )}
                    <span className={entry.stream === "stderr" ? "text-rose-300" : ""}>
                      {entry.line}
                    </span>
                  </div>
                ))
              )}
            </div>

            <AnimatePresence>
              {activeJob?.result !== undefined && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-3 font-mono text-[11px] text-emerald-200"
                >
                  <div className="mb-1 text-[10px] uppercase tracking-wider text-emerald-400">
                    Aggregated Result
                  </div>
                  <pre className="sd-selectable max-h-28 overflow-auto whitespace-pre-wrap break-words text-[10px]">
                    {JSON.stringify(activeJob.result, null, 2)}
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </div>
  );
}
