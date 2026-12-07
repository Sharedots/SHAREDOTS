import { encodeInviteCode } from "@sharedots/protocol/invite";

const COORDINATOR_ROUTES = {
  HEALTH: "/api/health",
  ROOMS: "/api/rooms",
  WORKERS: "/api/workers",
  JOBS: "/api/jobs",
  job: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}`,
  jobCancel: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}/cancel`,
  jobLogs: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}/logs`,
  ARTIFACTS_UPLOAD: "/api/artifacts/upload",
} as const;

export interface CoordinatorHealth {
  online: boolean;
  latencyMs?: number;
  protocolVersion?: number;
  error?: string;
}

export interface CreatedRoomInfo {
  roomId: string;
  name: string;
  secret: string;
  createdAt: number;
  coordinatorUrl: string;
  inviteCode: string;
}

export interface RoomWorkerInfo {
  workerId: string;
  status: string;
  hostname: string;
  os: string;
  arch: string;
  cpuCores: number;
  cpuUtilization: number;
  memoryTotalBytes: number;
  memoryAvailableBytes: number;
  runtimes: string[];
  gpus: string[];
  activeTaskIds: string[];
}

export interface JobTaskSummary {
  taskId: string;
  index: number;
  name: string;
  status: string;
  assignedWorkerId?: string;
}

export interface JobStatusDetail {
  jobId: string;
  name: string;
  status: string;
  runtime: string;
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  tasks?: JobTaskSummary[];
  result?: unknown;
  error?: string;
}

export interface JobLogEntry {
  ts?: number;
  taskId?: string;
  workerId?: string;
  stream?: "stdout" | "stderr" | "system";
  line: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return bytesToHex(new Uint8Array(digest));
}

export async function computeHmacSignature(
  roomSecret: string,
  method: string,
  path: string,
  timestampSec: number | string,
  roomId: string,
): Promise<string> {
  const canonical = `${method.toUpperCase()}\n${path}\n${String(timestampSec)}\n${roomId}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(roomSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(canonical));
  return bytesToHex(new Uint8Array(sig));
}

async function buildRoomAuthHeaders(
  roomId: string,
  token: string,
  method: string,
  path: string,
): Promise<Record<string, string>> {
  const ts = Math.floor(Date.now() / 1000);
  const sig = await computeHmacSignature(token, method, path, ts, roomId);
  return {
    "x-sharedots-room": roomId,
    "x-sharedots-ts": String(ts),
    "x-sharedots-sig": sig,
  };
}

export function normalizeCoordinatorUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function formatOfflineError(coordinatorUrl: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const clean = normalizeCoordinatorUrl(coordinatorUrl);
  if (
    msg.toLowerCase().includes("fetch") ||
    msg.toLowerCase().includes("network") ||
    msg.toLowerCase().includes("failed") ||
    msg.toLowerCase().includes("abort")
  ) {
    return `Coordinator offline at ${clean} (${msg}). Local workspace & guardrails remain active.`;
  }
  return msg;
}

export async function checkCoordinatorHealth(
  coordinatorUrl: string,
  timeoutMs = 3500,
): Promise<CoordinatorHealth> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base}${COORDINATOR_ROUTES.HEALTH}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      return { online: false, error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as { status?: string; protocolVersion?: number };
    return {
      online: true,
      latencyMs: Math.round(performance.now() - started),
      protocolVersion: data.protocolVersion,
    };
  } catch (err) {
    return {
      online: false,
      error: formatOfflineError(base, err),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function createCoordinatorRoom(
  coordinatorUrl: string,
  name?: string,
): Promise<CreatedRoomInfo> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  let res: Response;
  try {
    res = await fetch(`${base}${COORDINATOR_ROUTES.ROOMS}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name?.trim() || "desktop-room" }),
    });
  } catch (err) {
    throw new Error(formatOfflineError(base, err));
  }

  if (!res.ok) {
    throw new Error(`Failed to create room (HTTP ${res.status}): ${await res.text()}`);
  }

  const created = (await res.json()) as {
    roomId: string;
    name: string;
    secret: string;
    createdAt: number;
  };

  return {
    ...created,
    coordinatorUrl: base,
    inviteCode: encodeInviteCode(base, created.roomId, created.secret),
  };
}

export async function listRoomWorkers(
  coordinatorUrl: string,
  roomId: string,
): Promise<RoomWorkerInfo[]> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  const url = `${base}${COORDINATOR_ROUTES.WORKERS}?roomId=${encodeURIComponent(roomId)}`;
  let res: Response;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new Error(formatOfflineError(base, err));
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch room workers (HTTP ${res.status})`);
  }

  const body = (await res.json()) as { workers?: Array<Record<string, unknown>> };
  const rawList = Array.isArray(body.workers) ? body.workers : [];

  return rawList.map((rw) => {
    const caps = (rw.capabilities as Record<string, unknown>) || {};
    const cpu = (caps.cpu as Record<string, unknown>) || {};
    const mem = (caps.memory as Record<string, unknown>) || {};
    const gpus = (caps.gpus as Array<Record<string, unknown>>) || [];
    const activeTaskIds = Array.isArray(rw.activeTaskIds)
      ? (rw.activeTaskIds as string[])
      : rw.activeTaskId
        ? [String(rw.activeTaskId)]
        : [];

    return {
      workerId: String(rw.workerId || "unknown"),
      status: String(rw.status || "online"),
      hostname: String(caps.hostname || "worker"),
      os: String(caps.operatingSystem || "unknown"),
      arch: String(caps.architecture || "x64"),
      cpuCores: Number(cpu.cores || 0),
      cpuUtilization: Number(cpu.utilization || 0),
      memoryTotalBytes: Number(mem.total || 0),
      memoryAvailableBytes: Number(mem.available || 0),
      runtimes: Array.isArray(caps.supportedRuntimes)
        ? (caps.supportedRuntimes as string[])
        : [],
      gpus: gpus.map((g) => String(g.model || "GPU")),
      activeTaskIds,
    };
  });
}

export async function submitWorkspaceJob(params: {
  coordinatorUrl: string;
  roomId: string;
  token: string;
  filename: string;
  code: string;
  runtime: "python" | "wasm";
  partitions: number;
  cpuLimitPct: number;
  memLimitGb: number;
  gpuEnabled: boolean;
}): Promise<JobStatusDetail> {
  const base = normalizeCoordinatorUrl(params.coordinatorUrl);
  const bytes = new TextEncoder().encode(params.code);
  const sha256 = await sha256Hex(bytes);

  const uploadPath = COORDINATOR_ROUTES.ARTIFACTS_UPLOAD;
  const qs = new URLSearchParams({
    filename: params.filename,
    shared: "true",
  });

  let uploadRes: Response;
  try {
    uploadRes = await fetch(`${base}${uploadPath}?${qs.toString()}`, {
      method: "POST",
      headers: {
        "content-type": "application/octet-stream",
        "x-sha256": sha256,
        ...(await buildRoomAuthHeaders(params.roomId, params.token, "POST", uploadPath)),
      },
      body: bytes,
    });
  } catch (err) {
    throw new Error(formatOfflineError(base, err));
  }

  if (!uploadRes.ok) {
    throw new Error(`Script upload failed (HTTP ${uploadRes.status}): ${await uploadRes.text()}`);
  }
  const artifact = (await uploadRes.json()) as Record<string, unknown>;

  const partitions = Math.max(1, Math.min(32, Math.round(params.partitions)));
  const scriptBase = params.filename.replace(/\.[^.]+$/, "");
  const tasks = Array.from({ length: partitions }, (_, i) => ({
    index: i,
    name: `${scriptBase}-part-${i + 1}`,
    entrypoint: params.filename,
    args: ["--partition", String(i), "--partitions", String(partitions)],
    env: {},
    inputs: [artifact],
    outputFilename: `output_task_${i}.json`,
    metadata: { partition: i, partitions },
  }));

  const spec = {
    specVersion: 1,
    name: `desktop-${scriptBase}`,
    runtime: params.runtime,
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: Math.max(1, Math.round(params.cpuLimitPct / 25)),
      memory: `${Math.max(256, params.memLimitGb * 512)}MB`,
      gpu: params.gpuEnabled ? "required" : "optional",
    },
    timeoutSec: 300,
    retry: { maxAttempts: 2 },
    priority: 60,
    sharedArtifacts: [artifact],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "aggregated_output.json",
    },
  };

  const jobsPath = COORDINATOR_ROUTES.JOBS;
  let jobRes: Response;
  try {
    jobRes = await fetch(`${base}${jobsPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(await buildRoomAuthHeaders(params.roomId, params.token, "POST", jobsPath)),
      },
      body: JSON.stringify({ spec }),
    });
  } catch (err) {
    throw new Error(formatOfflineError(base, err));
  }

  if (!jobRes.ok) {
    throw new Error(`Job submission failed (HTTP ${jobRes.status}): ${await jobRes.text()}`);
  }

  return (await jobRes.json()) as JobStatusDetail;
}

export async function fetchJobDetail(
  coordinatorUrl: string,
  jobId: string,
): Promise<JobStatusDetail> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  const res = await fetch(`${base}${COORDINATOR_ROUTES.job(jobId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch job ${jobId} (HTTP ${res.status})`);
  }
  return (await res.json()) as JobStatusDetail;
}

export async function fetchJobLogs(
  coordinatorUrl: string,
  jobId: string,
  limit = 200,
): Promise<JobLogEntry[]> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  const res = await fetch(`${base}${COORDINATOR_ROUTES.jobLogs(jobId)}?limit=${limit}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { logs?: JobLogEntry[] };
  return Array.isArray(data.logs) ? data.logs : [];
}

export async function cancelWorkspaceJob(
  coordinatorUrl: string,
  roomId: string,
  token: string,
  jobId: string,
): Promise<JobStatusDetail> {
  const base = normalizeCoordinatorUrl(coordinatorUrl);
  const path = COORDINATOR_ROUTES.jobCancel(jobId);
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(await buildRoomAuthHeaders(roomId, token, "POST", path)),
    },
    body: JSON.stringify({ reason: "Cancelled from Sharedots Desktop" }),
  });
  if (!res.ok) {
    throw new Error(`Failed to cancel job (HTTP ${res.status})`);
  }
  return (await res.json()) as JobStatusDetail;
}
