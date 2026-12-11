import {
  ChevronDown,
  ChevronRight,
  Database,
  FileCode2,
  FolderOpen,
  PanelBottom,
  PanelLeft,
  Paperclip,
  Play,
  Plus,
  RotateCcw,
  Square,
  Terminal,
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

  // VS Code-style IDE UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [scriptsExpanded, setScriptsExpanded] = useState(true);
  const [inputsExpanded, setInputsExpanded] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<"output" | "results">("output");
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lineCount = useMemo(() => Math.max(1, code.split("\n").length), [code]);
  const totalDatasetBytes = useMemo(
    () => datasets.reduce((sum, ds) => sum + ds.sizeBytes, 0),
    [datasets],
  );

  const handleSelectPreset = (preset: WorkspacePreset) => {
    setSelectedPresetId(preset.id);
    setFilename(preset.filename);
    setRuntime(preset.runtime);
    setPartitions(preset.defaultPartitions);
    setCode(preset.code);
    setRunError(null);
  };

  const handleNewScript = () => {
    setSelectedPresetId("custom");
    setFilename("untitled.py");
    setRuntime("python");
    setPartitions(2);
    setCode(
      `import argparse, json\n\nparser = argparse.ArgumentParser()\nparser.add_argument("--partition", type=int, default=0)\nparser.add_argument("--partitions", type=int, default=2)\nargs, _ = parser.parse_known_args()\n\nwith open(f"output_task_{args.partition}.json", "w") as f:\n    json.dump({"partition": args.partition}, f)\n`,
    );
    setRunError(null);
  };

  const handleReset = () => {
    const preset = WORKSPACE_PRESETS.find((p) => p.id === selectedPresetId) ?? defaultPreset;
    handleSelectPreset(preset);
  };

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
    setInputsExpanded(true);
  };

  const handleRemoveDataset = (name: string) => {
    setDatasets((prev) => prev.filter((d) => d.name !== name));
  };

  const updateCursorFromElement = (el: HTMLTextAreaElement) => {
    const pos = el.selectionStart ?? 0;
    const upto = el.value.slice(0, pos);
    const lines = upto.split("\n");
    setCursorPos({
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1,
    });
  };

  const handleRun = async () => {
    setRunError(null);
    setPanelOpen(true);
    setPanelTab("output");
    try {
      await onRunJob({ filename, code, runtime, partitions, datasets });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (!isSubmitting && code.trim()) {
        void handleRun();
      }
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}    ${code.slice(end)}`;
      setCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
        updateCursorFromElement(target);
      });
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
  const frameBorderClass = isRoomConnected ? "border-emerald-500/25" : "border-white/[0.08]";

  return (
    <div
      className={`flex h-full min-h-[520px] flex-col overflow-hidden rounded-xl border bg-[#0C0C0F] transition-colors duration-300 ${frameBorderClass}`}
    >
      {/* Hidden file input for dataset attachments */}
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

      {/* Offline / No-Room Slim Banner */}
      <AnimatePresence>
        {(!roomId || coordinatorOnline === false) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/[0.06] px-3 py-1.5 text-[11px]"
          >
            <span className="truncate text-amber-200">
              {coordinatorOnline === false
                ? `Offline (${coordinatorUrl || "coordinator"}) — local editing active`
                : "Standalone mode — connect a room to run across workers"}
            </span>
            <button
              type="button"
              onClick={onOpenMeshTab}
              className="shrink-0 rounded border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-medium text-amber-200 hover:bg-amber-400/20"
            >
              Connect Room
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main IDE Body: Left Explorer + Editor/Panel */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* VS Code-style Explorer Sidebar */}
        {sidebarOpen && (
          <aside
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
            className={`flex w-56 shrink-0 flex-col border-r bg-[#101014] transition-colors ${
              isDraggingFiles ? "border-emerald-400/60 bg-emerald-500/[0.06]" : "border-white/[0.07]"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Explorer
              </span>
              <button
                type="button"
                onClick={handleNewScript}
                title="New script"
                className="rounded p-0.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-1 text-xs">
              {/* SCRIPTS folder */}
              <div>
                <button
                  type="button"
                  onClick={() => setScriptsExpanded((v) => !v)}
                  className="flex w-full items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
                >
                  {scriptsExpanded ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                  <FolderOpen className="h-3 w-3 text-zinc-500" />
                  <span>Scripts</span>
                </button>

                {scriptsExpanded && (
                  <div className="space-y-0.5 px-1.5 pb-2">
                    {WORKSPACE_PRESETS.map((preset) => {
                      const active = selectedPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          title={preset.description}
                          className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                            active
                              ? isRoomConnected
                                ? "bg-emerald-500/15 text-emerald-200"
                                : "bg-[#CF9FFF]/15 text-[#E9D5FF]"
                              : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                          }`}
                        >
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                          <span className="truncate font-mono text-[11px]">{preset.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* INPUTS / DATASETS folder */}
              <div className="border-t border-white/[0.05] pt-1">
                <div className="flex items-center justify-between px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setInputsExpanded((v) => !v)}
                    className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
                  >
                    {inputsExpanded ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                    <Database className="h-3 w-3 text-zinc-500" />
                    <span>inputs/</span>
                  </button>
                  <div className="flex items-center gap-1">
                    {datasets.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setDatasets([])}
                        className="rounded px-1 text-[10px] text-zinc-500 hover:text-zinc-200"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Attach dataset or image archive"
                      className="inline-flex items-center gap-0.5 rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-white/[0.08]"
                    >
                      <Paperclip className="h-2.5 w-2.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {inputsExpanded && (
                  <div className="px-2 pb-2">
                    {datasets.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-1 w-full rounded-lg border border-dashed border-white/[0.1] bg-[#09090B]/60 px-2 py-2.5 text-center text-[10px] text-zinc-500 hover:border-white/25 hover:text-zinc-300"
                      >
                        Drop or click to attach datasets
                      </button>
                    ) : (
                      <div className="space-y-1 pt-1">
                        {datasets.map((ds) => (
                          <div
                            key={ds.name}
                            className="flex items-center justify-between gap-1 rounded border border-white/[0.06] bg-[#09090B] px-2 py-1 font-mono text-[10px] text-zinc-300"
                          >
                            <span className="truncate" title={ds.name}>
                              {ds.name}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              <span className="text-[9px] text-zinc-500">
                                {formatBytes(ds.sizeBytes)}
                              </span>
                              <button
                                type="button"
                                aria-label={`Remove ${ds.name}`}
                                onClick={() => handleRemoveDataset(ds.name)}
                                className="text-zinc-500 hover:text-rose-300"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Center Editor + Bottom Integrated Panel */}
        <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
          {/* VS Code Editor Tab Bar & Run Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#141418] px-2 py-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                title="Toggle Explorer"
                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <PanelLeft className="h-3.5 w-3.5" />
              </button>

              {/* Active File Tab */}
              <div
                className={`flex items-center gap-1.5 rounded-t-md border border-b-0 px-2.5 py-1 ${
                  isRoomConnected
                    ? "border-emerald-500/25 bg-[#09090B]"
                    : "border-white/[0.08] bg-[#09090B]"
                }`}
              >
                <FileCode2
                  className={`h-3.5 w-3.5 ${
                    isRoomConnected ? "text-emerald-400" : "text-[#CF9FFF]"
                  }`}
                />
                <input
                  type="text"
                  aria-label="Script filename"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="w-32 bg-transparent font-mono text-xs text-zinc-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Target runtime"
                value={runtime}
                onChange={(e) => setRuntime(e.target.value as "python" | "wasm")}
                className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-1 font-mono text-[11px] text-zinc-300 focus:outline-none"
              >
                <option value="python">python</option>
                <option value="wasm">wasm</option>
              </select>

              <div className="flex items-center gap-1 rounded border border-white/[0.08] bg-[#09090B] px-2 py-1 text-[11px]">
                <span className="text-zinc-500">Shards</span>
                <input
                  type="number"
                  aria-label="Partitions"
                  min={1}
                  max={16}
                  value={partitions}
                  onChange={(e) =>
                    setPartitions(Math.max(1, Math.min(16, Number(e.target.value) || 1)))
                  }
                  className="w-8 bg-transparent text-center font-mono text-zinc-100 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleReset}
                title="Reset to preset"
                className="rounded border border-white/[0.08] bg-white/[0.03] p-1 text-zinc-400 hover:text-zinc-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setPanelOpen((v) => !v)}
                title="Toggle Output Panel"
                className="rounded border border-white/[0.08] bg-white/[0.03] p-1 text-zinc-400 hover:text-zinc-100"
              >
                <PanelBottom className="h-3.5 w-3.5" />
              </button>

              {isJobActive ? (
                <button
                  type="button"
                  onClick={onCancelJob}
                  className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting || !code.trim()}
                  onClick={handleRun}
                  title="Run on Room (Ctrl+Enter)"
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-[11px] font-semibold text-zinc-950 transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                    isRoomConnected
                      ? "bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200"
                      : "bg-[#CF9FFF] hover:bg-[#E9D5FF]"
                  }`}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{isSubmitting ? "Running..." : "Run on Room"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Code Editor Surface */}
          <div className="flex flex-1 min-h-[180px] overflow-hidden bg-[#09090B]">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="select-none overflow-hidden border-r border-white/[0.05] bg-[#0B0B0E] px-2.5 py-3 text-right font-mono text-[11px] leading-5 text-zinc-600"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              aria-label="Workspace code editor"
              spellCheck={false}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                updateCursorFromElement(e.currentTarget);
              }}
              onClick={(e) => updateCursorFromElement(e.currentTarget)}
              onKeyUp={(e) => updateCursorFromElement(e.currentTarget)}
              onScroll={(e) => {
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }
              }}
              onKeyDown={handleEditorKeyDown}
              className="sd-code flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-5 text-zinc-100 focus:outline-none"
            />
          </div>

          {/* VS Code Bottom Integrated Panel (Output / Results) */}
          {panelOpen && (
            <section className="flex h-48 shrink-0 flex-col border-t border-white/[0.08] bg-[#101014]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1">
                <div className="flex items-center gap-3 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPanelTab("output")}
                    className={`flex items-center gap-1.5 border-b-2 py-0.5 font-medium transition-colors ${
                      panelTab === "output"
                        ? isRoomConnected
                          ? "border-emerald-400 text-zinc-100"
                          : "border-[#CF9FFF] text-zinc-100"
                        : "border-transparent text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <Terminal className="h-3 w-3" />
                    <span>Output</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelTab("results")}
                    className={`flex items-center gap-1.5 border-b-2 py-0.5 font-medium transition-colors ${
                      panelTab === "results"
                        ? isRoomConnected
                          ? "border-emerald-400 text-zinc-100"
                          : "border-[#CF9FFF] text-zinc-100"
                        : "border-transparent text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <span>Results</span>
                    {activeJob?.result !== undefined && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                </div>

                {activeJob && (
                  <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-400">
                    <span>
                      {activeJob.completedTasks}/{activeJob.totalTasks} ({progressPct}%)
                    </span>
                    <span className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-zinc-300">
                      {activeJob.status.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>

              {activeJob && (
                <div className="h-0.5 w-full bg-zinc-800">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className={`h-full transition-all duration-300 ${
                      isRoomConnected ? "bg-emerald-400" : "bg-[#CF9FFF]"
                    }`}
                  />
                </div>
              )}

              <div className="sd-selectable flex-1 overflow-y-auto p-2.5 font-mono text-[11px]">
                {runError && (
                  <div className="mb-2 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-rose-300">
                    {runError}
                  </div>
                )}

                {panelTab === "output" ? (
                  jobLogs.length === 0 ? (
                    <div className="text-zinc-600">
                      {roomId
                        ? "Ready. Press Run on Room (Ctrl+Enter) to execute across workers."
                        : "Standalone mode. Connect a room in Mesh & Node to dispatch jobs."}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {jobLogs.map((entry, idx) => (
                        <div key={idx} className="leading-relaxed text-zinc-300">
                          {entry.workerId && (
                            <span
                              className={`mr-1.5 ${
                                isRoomConnected ? "text-emerald-300" : "text-[#CF9FFF]"
                              }`}
                            >
                              [{entry.workerId.slice(0, 8)}]
                            </span>
                          )}
                          <span className={entry.stream === "stderr" ? "text-rose-300" : ""}>
                            {entry.line}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                ) : activeJob?.result !== undefined ? (
                  <pre className="whitespace-pre-wrap break-words text-[11px] text-emerald-200">
                    {JSON.stringify(activeJob.result, null, 2)}
                  </pre>
                ) : (
                  <div className="text-zinc-600">No aggregated result yet.</div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* VS Code Bottom Status Bar */}
      <footer
        className={`flex h-6 shrink-0 items-center justify-between border-t px-3 font-mono text-[10px] ${
          isRoomConnected
            ? "border-emerald-500/20 bg-emerald-950/30 text-emerald-200"
            : "border-white/[0.06] bg-[#141418] text-zinc-400"
        }`}
      >
        <div className="flex items-center gap-3">
          <span>{isRoomConnected ? `● #${roomId}` : "○ Standalone"}</span>
          <span>{runtime}</span>
          <span>{partitions} shards</span>
        </div>
        <div className="flex items-center gap-3">
          {datasets.length > 0 && (
            <span>
              {datasets.length} input(s) · {formatBytes(totalDatasetBytes)}
            </span>
          )}
          <span>
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          <span>UTF-8</span>
        </div>
      </footer>
    </div>
  );
}
