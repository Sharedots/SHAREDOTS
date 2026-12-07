export interface WorkerStatus {
  is_running: boolean;
  is_paused: boolean;
  worker_id?: string;
  coordinator_url?: string;
  room_id?: string;
  cpu_usage: number;
  memory_used_bytes: number;
  memory_total_bytes: number;
}

export interface HostInfo {
  hostname: string;
  os: string;
  arch: string;
  cpu_cores: number;
  cpu_model: string;
  memory_total_bytes: number;
  gpu_models: string[];
  supported_runtimes: string[];
  python_version?: string | null;
  numpy_version?: string | null;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

export async function tauriInvoke<T>(
  cmd: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  if (isTauriRuntime()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<T>(cmd, args);
  }

  // Browser / Vitest fallback mocks when running outside Tauri shell
  if (cmd === "get_worker_status") {
    return {
      is_running: false,
      is_paused: false,
      cpu_usage: 14.2,
      memory_used_bytes: 6.4 * 1024 ** 3,
      memory_total_bytes: 16 * 1024 ** 3,
    } as unknown as T;
  }

  if (cmd === "get_host_info") {
    return {
      hostname: "local-workstation",
      os: "windows",
      arch: "x86_64",
      cpu_cores: 16,
      cpu_model: "Intel Core i7",
      memory_total_bytes: 16 * 1024 ** 3,
      gpu_models: [],
      supported_runtimes: ["python", "wasm"],
      python_version: "3.12",
      numpy_version: "2.1.0",
    } as unknown as T;
  }

  return {} as T;
}
