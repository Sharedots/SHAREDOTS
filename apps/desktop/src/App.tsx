import { decodeInviteCode } from "@sharedots/protocol/invite";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { ActivityFeed, type ActivityEvent } from "./components/ActivityFeed";
import { ExitRoomModal } from "./components/ExitRoomModal";
import { JoinModal } from "./components/JoinModal";
import { ResourceSliders } from "./components/ResourceSliders";
import { StatusHeader, type DesktopTab } from "./components/StatusHeader";
import { WelcomeSplash } from "./components/WelcomeSplash";
import { WorkspaceIDE } from "./components/WorkspaceIDE";
import {
  cancelWorkspaceJob,
  checkCoordinatorHealth,
  createCoordinatorRoom,
  fetchJobDetail,
  fetchJobLogs,
  listRoomWorkers,
  normalizeCoordinatorUrl,
  submitWorkspaceJob,
  type AttachedDatasetFile,
  type CoordinatorHealth,
  type JobLogEntry,
  type JobStatusDetail,
  type RoomWorkerInfo,
} from "./services/coordinator";
import { tauriInvoke, type HostInfo, type WorkerStatus } from "./services/tauri";

interface ToastItem {
  id: string;
  tone: "ok" | "warn" | "err" | "info";
  text: string;
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export function App() {
  const [hasEnteredDashboard, setHasEnteredDashboard] = useState<boolean>(false);
  const [skipSplash, setSkipSplash] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<DesktopTab>("workspace");

  const [status, setStatus] = useState<WorkerStatus>({
    is_running: false,
    is_paused: false,
    cpu_usage: 0,
    memory_used_bytes: 0,
    memory_total_bytes: 16 * 1024 ** 3,
  });

  const [hostInfo, setHostInfo] = useState<HostInfo>({
    hostname: "Detecting...",
    os: "windows",
    arch: "x64",
    cpu_cores: 8,
    cpu_model: "Probing hardware...",
    memory_total_bytes: 16 * 1024 ** 3,
    gpu_models: [],
    supported_runtimes: ["python", "wasm"],
  });

  // Room session (works for both Created rooms and Joined rooms)
  const [roomSession, setRoomSession] = useState<{
    coordinatorUrl: string;
    roomId: string;
    token: string;
    inviteCode?: string;
  } | null>(null);
  const [coordinatorHealth, setCoordinatorHealth] = useState<CoordinatorHealth | null>(null);
  const [roomWorkers, setRoomWorkers] = useState<RoomWorkerInfo[]>([]);

  // Resource guardrails
  const [cpuLimit, setCpuLimit] = useState<number>(50);
  const [memLimitGb, setMemLimitGb] = useState<number>(8);
  const [gpuEnabled, setGpuEnabled] = useState<boolean>(false);

  // Modal & telemetry
  const [showSwitchModal, setShowSwitchModal] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [uptimeSec, setUptimeSec] = useState<number>(0);
  const [completedTasks, setCompletedTasks] = useState<number>(0);
  const [events, setEvents] = useState<ActivityEvent[]>([
    { id: "init", ts: nowTime(), level: "info", text: "Sharedots Desktop initialized · probing host hardware" },
  ]);

  // Workspace IDE job state
  const [activeJob, setActiveJob] = useState<JobStatusDetail | null>(null);
  const [jobLogs, setJobLogs] = useState<JobLogEntry[]>([]);
  const [isSubmittingJob, setIsSubmittingJob] = useState<boolean>(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((tone: ToastItem["tone"], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const pushEvent = useCallback((level: ActivityEvent["level"], text: string) => {
    setEvents((prev) => [
      { id: `${Date.now()}-${Math.random()}`, ts: nowTime(), level, text },
      ...prev.slice(0, 29),
    ]);
  }, []);

  // Discover real host hardware once on startup
  useEffect(() => {
    let active = true;
    tauriInvoke<HostInfo>("get_host_info")
      .then((info) => {
        if (!active || !info || !info.hostname) return;
        setHostInfo(info);
        const totalGb = Math.max(2, Math.round(info.memory_total_bytes / 1024 ** 3));
        setMemLimitGb(Math.max(1, Math.round(totalGb / 2)));
        pushEvent(
          "ok",
          `Host ready: ${info.cpu_cores} cores · ${totalGb} GB RAM · [${info.supported_runtimes.join(", ")}]`,
        );
      })
      .catch(() => {
        // fallback defaults
      });
    return () => {
      active = false;
    };
  }, [pushEvent]);

  // Poll live telemetry every 2s
  useEffect(() => {
    let active = true;
    const fetchStatus = async () => {
      try {
        const res = await tauriInvoke<WorkerStatus>("get_worker_status");
        if (active && res) {
          setStatus(res);
          if (res.is_running && !res.is_paused) {
            setUptimeSec((prev) => prev + 2);
          }
        }
      } catch {
        // ignore transient poll error
      }
    };

    void fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Poll coordinator health & room workers when a room session is active
  useEffect(() => {
    if (!roomSession) return;
    let active = true;

    const pollRoom = async () => {
      const health = await checkCoordinatorHealth(roomSession.coordinatorUrl);
      if (!active) return;
      setCoordinatorHealth(health);
      if (health.online) {
        try {
          const workers = await listRoomWorkers(roomSession.coordinatorUrl, roomSession.roomId);
          if (active) setRoomWorkers(workers);
        } catch {
          // ignore transient worker poll error
        }
      }
    };

    void pollRoom();
    const interval = setInterval(pollRoom, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [roomSession]);

  // Poll active workspace job status + logs
  useEffect(() => {
    if (!activeJob || !roomSession) return;
    const terminal = ["completed", "failed", "cancelled"].includes(activeJob.status.toLowerCase());
    if (terminal) return;

    let active = true;
    const pollJob = async () => {
      try {
        const [detail, logs] = await Promise.all([
          fetchJobDetail(roomSession.coordinatorUrl, activeJob.jobId),
          fetchJobLogs(roomSession.coordinatorUrl, activeJob.jobId),
        ]);
        if (!active) return;
        setActiveJob(detail);
        if (logs.length > 0) setJobLogs(logs);
        if (detail.status.toLowerCase() === "completed") {
          setCompletedTasks((prev) => prev + detail.completedTasks);
          pushEvent("ok", `Job ${detail.name} completed (${detail.completedTasks}/${detail.totalTasks} tasks)`);
          pushToast("ok", `Job ${detail.name} completed`);
        }
      } catch {
        // ignore transient poll error
      }
    };

    const interval = setInterval(pollJob, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeJob, roomSession, pushEvent, pushToast]);

  const handleTogglePause = async () => {
    const nextPaused = !status.is_paused;
    await tauriInvoke("toggle_pause", { paused: nextPaused });
    setStatus((prev) => ({ ...prev, is_paused: nextPaused }));
    pushEvent(nextPaused ? "warn" : "ok", nextPaused ? "Compute contribution paused" : "Compute contribution resumed");
    pushToast(nextPaused ? "warn" : "ok", nextPaused ? "Worker paused" : "Worker resumed");
  };

  const handleJoin = async (inviteCodeOrUrl: string) => {
    const decoded = decodeInviteCode(inviteCodeOrUrl);
    const coordinatorUrl = decoded
      ? decoded.coordinatorUrl
      : normalizeCoordinatorUrl(inviteCodeOrUrl || "https://sharedots.onrender.com");
    const roomId = decoded ? decoded.roomId : "default-room";
    const token = decoded ? decoded.token : "sec_default";

    await tauriInvoke("join_room", { inviteCodeOrUrl });
    setUptimeSec(0);
    const refreshed = await tauriInvoke<WorkerStatus>("get_worker_status");
    setStatus(refreshed);
    setRoomSession({
      coordinatorUrl,
      roomId: refreshed.room_id || roomId,
      token,
      inviteCode: decoded ? inviteCodeOrUrl.trim() : undefined,
    });
    const health = await checkCoordinatorHealth(coordinatorUrl);
    setCoordinatorHealth(health);

    pushEvent("ok", `Joined mesh room #${refreshed.room_id || roomId}`);
    pushToast(
      health.online ? "ok" : "warn",
      health.online
        ? `Joined room #${refreshed.room_id || roomId}`
        : `Joined #${refreshed.room_id || roomId} (coordinator currently offline)`,
    );
    setHasEnteredDashboard(true);
  };

  const handleCreateRoom = async (
    coordinatorUrl: string,
    roomName: string,
    alsoContribute: boolean,
  ) => {
    const created = await createCoordinatorRoom(coordinatorUrl, roomName);
    setRoomSession({
      coordinatorUrl: created.coordinatorUrl,
      roomId: created.roomId,
      token: created.secret,
      inviteCode: created.inviteCode,
    });
    setCoordinatorHealth({ online: true, latencyMs: 1 });
    pushEvent("ok", `Created room #${created.roomId} (${created.name})`);
    pushToast("ok", `Room #${created.roomId} created · invite ready`);

    if (alsoContribute) {
      await tauriInvoke("join_room", { inviteCodeOrUrl: created.inviteCode });
      const refreshed = await tauriInvoke<WorkerStatus>("get_worker_status");
      setStatus(refreshed);
      pushEvent("ok", `Local worker joined #${created.roomId}`);
    }
    setHasEnteredDashboard(true);
  };

  const handleCheckHealth = async (coordinatorUrl: string) => {
    const health = await checkCoordinatorHealth(coordinatorUrl);
    setCoordinatorHealth(health);
    if (health.online) {
      pushToast("ok", `Coordinator online (${health.latencyMs}ms)`);
      pushEvent("ok", `Coordinator ${coordinatorUrl} reachable (${health.latencyMs}ms)`);
    } else {
      pushToast("warn", `Server offline at ${normalizeCoordinatorUrl(coordinatorUrl)}`);
      pushEvent("warn", health.error || "Coordinator offline");
    }
  };

  const handleDisconnect = async () => {
    await tauriInvoke("disconnect_room");
    setShowExitConfirm(false);
    setUptimeSec(0);
    setRoomSession(null);
    setRoomWorkers([]);
    setCoordinatorHealth(null);
    setActiveJob(null);
    setJobLogs([]);
    setStatus((prev) => ({
      ...prev,
      is_running: false,
      is_paused: false,
      room_id: undefined,
      coordinator_url: undefined,
    }));
    setSkipSplash(true);
    setHasEnteredDashboard(false);
    pushEvent("warn", "Disconnected from compute room");
    pushToast("info", "Exited compute room");
  };

  const applyLimits = async (nextCpu: number, nextMemGb: number, nextGpu: boolean) => {
    await tauriInvoke("update_limits", {
      cpuLimit: nextCpu,
      memoryLimitMb: nextMemGb * 1024,
      gpu: nextGpu,
    });
  };

  const handleCpuChange = async (pct: number) => {
    setCpuLimit(pct);
    await applyLimits(pct, memLimitGb, gpuEnabled);
    pushEvent("info", `CPU allocation set to ${pct}%`);
  };

  const handleMemChange = async (gb: number) => {
    setMemLimitGb(gb);
    await applyLimits(cpuLimit, gb, gpuEnabled);
  };

  const handleGpuChange = async (enabled: boolean) => {
    setGpuEnabled(enabled);
    await applyLimits(cpuLimit, memLimitGb, enabled);
    pushEvent("info", `GPU acceleration ${enabled ? "enabled" : "disabled"}`);
  };

  const handleRunWorkspaceJob = async (params: {
    filename: string;
    code: string;
    runtime: "python" | "wasm";
    partitions: number;
    datasets?: AttachedDatasetFile[];
  }) => {
    if (!roomSession) {
      throw new Error("No active room. Create or join a room in Mesh & Node first.");
    }
    setIsSubmittingJob(true);
    const dsCount = params.datasets?.length ?? 0;
    setJobLogs([
      {
        stream: "system",
        line:
          dsCount > 0
            ? `Uploading ${params.filename} + ${dsCount} dataset file(s) (${params.partitions} shards)...`
            : `Uploading ${params.filename} (${params.partitions} shards)...`,
      },
    ]);
    try {
      const detail = await submitWorkspaceJob({
        coordinatorUrl: roomSession.coordinatorUrl,
        roomId: roomSession.roomId,
        token: roomSession.token,
        filename: params.filename,
        code: params.code,
        runtime: params.runtime,
        partitions: params.partitions,
        cpuLimitPct: cpuLimit,
        memLimitGb,
        gpuEnabled,
        datasets: params.datasets,
        onProgress: (msg) => {
          setJobLogs((prev) => [...prev, { stream: "system", line: msg }]);
        },
      });
      setActiveJob(detail);
      setJobLogs((prev) => [
        ...prev,
        { stream: "system", line: `Dispatched job ${detail.jobId} (${detail.totalTasks} tasks) -> ${detail.status}` },
      ]);
      pushEvent("ok", `Dispatched ${params.filename} across #${roomSession.roomId}`);
      pushToast("ok", `Job dispatched (${detail.totalTasks} tasks)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setJobLogs((prev) => [...prev, { stream: "stderr", line: msg }]);
      pushEvent("err", msg);
      throw err;
    } finally {
      setIsSubmittingJob(false);
    }
  };

  const handleCancelWorkspaceJob = async () => {
    if (!activeJob || !roomSession) return;
    const cancelled = await cancelWorkspaceJob(
      roomSession.coordinatorUrl,
      roomSession.roomId,
      roomSession.token,
      activeJob.jobId,
    );
    setActiveJob(cancelled);
    setJobLogs((prev) => [...prev, { stream: "system", line: "Job cancelled by user." }]);
    pushEvent("warn", `Cancelled job ${activeJob.jobId}`);
  };

  const effectiveRoomId = roomSession?.roomId || status.room_id;
  const effectiveCoordUrl = roomSession?.coordinatorUrl || status.coordinator_url;
  const roomState: "standalone" | "connected" | "offline" = effectiveRoomId
    ? coordinatorHealth?.online === false
      ? "offline"
      : "connected"
    : "standalone";
  const totalCores = hostInfo.cpu_cores || 8;
  const totalMemGb = Math.max(
    2,
    Math.round((status.memory_total_bytes || hostInfo.memory_total_bytes) / 1024 ** 3) || 16,
  );
  const memoryUsedMb = Math.round(status.memory_used_bytes / 1024 ** 2);

  const hasActiveJob =
    activeJob !== null &&
    !["completed", "failed", "cancelled"].includes(activeJob.status.toLowerCase());

  if (!hasEnteredDashboard) {
    return (
      <MotionConfig reducedMotion="user">
        <WelcomeSplash
          skipSplash={skipSplash}
          onJoin={handleJoin}
          onCreateRoom={handleCreateRoom}
          onCheckHealth={handleCheckHealth}
          onEnterStandalone={() => {
            setSkipSplash(true);
            setHasEnteredDashboard(true);
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-room-state={roomState}
        className="sd-shell flex h-screen w-full flex-col bg-[#09090B] text-zinc-100"
      >
        <StatusHeader
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          isRunning={status.is_running}
          isPaused={status.is_paused}
          roomId={effectiveRoomId}
          coordinatorUrl={effectiveCoordUrl}
          inviteCode={roomSession?.inviteCode}
          coordinatorOnline={coordinatorHealth ? coordinatorHealth.online : null}
          onTogglePause={handleTogglePause}
          onDisconnect={() => setShowExitConfirm(true)}
          onOpenSwitchRoom={() => setShowSwitchModal(true)}
          onCopyInvite={() => pushToast("ok", "Invite code copied to clipboard")}
        />

        <main className="flex-1 overflow-y-auto px-5 py-4">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto h-full max-w-[1200px]"
          >
              {activeTab === "workspace" && (
                <WorkspaceIDE
                  roomId={effectiveRoomId}
                  coordinatorUrl={effectiveCoordUrl}
                  coordinatorOnline={coordinatorHealth ? coordinatorHealth.online : null}
                  activeJob={activeJob}
                  jobLogs={jobLogs}
                  isSubmitting={isSubmittingJob}
                  onRunJob={handleRunWorkspaceJob}
                  onCancelJob={handleCancelWorkspaceJob}
                  onOpenMeshTab={() => setActiveTab("mesh")}
                />
              )}

              {activeTab === "mesh" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="flex flex-col gap-4 md:col-span-7">
                    <JoinModal
                      isRunning={status.is_running}
                      roomId={effectiveRoomId}
                      coordinatorUrl={effectiveCoordUrl}
                      inviteCode={roomSession?.inviteCode}
                      coordinatorHealth={coordinatorHealth}
                      onJoin={handleJoin}
                      onCreateRoom={handleCreateRoom}
                      onCheckHealth={handleCheckHealth}
                      onExitRoom={() => setShowExitConfirm(true)}
                    />

                    <ResourceSliders
                      cpuLimit={cpuLimit}
                      memLimitGb={memLimitGb}
                      gpuEnabled={gpuEnabled}
                      totalCores={totalCores}
                      totalMemGb={totalMemGb}
                      gpuModels={hostInfo.gpu_models}
                      onChangeCpu={handleCpuChange}
                      onChangeMem={handleMemChange}
                      onToggleGpu={handleGpuChange}
                    />
                  </div>

                  <div className="md:col-span-5">
                    <ActivityFeed
                      isRunning={status.is_running}
                      cpuUsagePct={status.cpu_usage}
                      memoryUsedMb={memoryUsedMb}
                      memoryTotalGb={totalMemGb}
                      completedTasks={completedTasks}
                      uptimeSec={uptimeSec}
                      hostname={hostInfo.hostname}
                      osLabel={`${hostInfo.os}/${hostInfo.arch}`}
                      cpuModel={hostInfo.cpu_model}
                      workerId={status.worker_id}
                      runtimes={hostInfo.supported_runtimes}
                      events={events}
                      roomWorkers={roomWorkers}
                    />
                  </div>
                </div>
              )}

              {activeTab === "telemetry" && (
                <div className="mx-auto max-w-3xl h-full">
                  <ActivityFeed
                    isRunning={status.is_running}
                    cpuUsagePct={status.cpu_usage}
                    memoryUsedMb={memoryUsedMb}
                    memoryTotalGb={totalMemGb}
                    completedTasks={completedTasks}
                    uptimeSec={uptimeSec}
                    hostname={hostInfo.hostname}
                    osLabel={`${hostInfo.os}/${hostInfo.arch}`}
                    cpuModel={hostInfo.cpu_model}
                    workerId={status.worker_id}
                    runtimes={hostInfo.supported_runtimes}
                    events={events}
                    roomWorkers={roomWorkers}
                  />
                </div>
              )}
            </motion.div>
        </main>

        <footer
          className={`border-t px-5 py-2 text-[11px] transition-colors duration-300 ${
            roomState === "connected"
              ? "border-emerald-500/20 bg-[#090F0D]/90 text-emerald-200/70"
              : "border-white/[0.06] bg-[#0B0B0E] text-zinc-500"
          }`}
        >
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
            <span className="font-mono truncate">
              {roomState === "connected" && effectiveRoomId ? (
                <>
                  <span className="text-emerald-400">●</span> Mesh Connected · #{effectiveRoomId} ·{" "}
                </>
              ) : (
                "Sharedots Worker Daemon · "
              )}
              {hostInfo.python_version ? `Python ${hostInfo.python_version}` : "Python/WASI"}
              {hostInfo.numpy_version ? ` · NumPy ${hostInfo.numpy_version}` : ""}
            </span>
            <span className="font-mono text-zinc-400 shrink-0">
              Limits: {cpuLimit}% CPU · {memLimitGb} GB RAM · {gpuEnabled ? "GPU On" : "CPU/WASI"}
            </span>
          </div>
        </footer>

        {/* Toast Stack */}
        <div className="pointer-events-none fixed bottom-10 right-5 z-50 flex flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => {
              const cls =
                t.tone === "ok"
                  ? "border-emerald-500/35 bg-[#0D1311]/95 text-emerald-200"
                  : t.tone === "warn"
                    ? "border-amber-500/35 bg-[#13110D]/95 text-amber-200"
                    : t.tone === "err"
                      ? "border-rose-500/35 bg-[#140D0F]/95 text-rose-200"
                      : "border-white/15 bg-[#111114]/95 text-zinc-200";
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-lg border px-3.5 py-2 font-mono text-xs shadow-xl backdrop-blur-md ${cls}`}
                >
                  {t.text}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {showSwitchModal && (
            <JoinModal
              isModal
              isRunning={status.is_running}
              roomId={effectiveRoomId}
              coordinatorUrl={effectiveCoordUrl}
              coordinatorHealth={coordinatorHealth}
              onClose={() => setShowSwitchModal(false)}
              onJoin={handleJoin}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showExitConfirm && (
            <ExitRoomModal
              roomId={effectiveRoomId}
              isContributing={status.is_running}
              hasActiveJob={hasActiveJob}
              onConfirm={handleDisconnect}
              onCancel={() => setShowExitConfirm(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;
