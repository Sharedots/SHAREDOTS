import { decodeInviteCode } from "@sharedots/protocol/invite";
import { describe, expect, it, vi } from "vitest";
import {
  cancelWorkspaceJob,
  checkCoordinatorHealth,
  computeHmacSignature,
  createCoordinatorRoom,
  formatBytes,
  formatOfflineError,
  getArtifactDownloadUrl,
  listRoomWorkers,
  sha256Hex,
  submitWorkspaceJob,
  uploadWorkspaceArtifact,
} from "./coordinator";

describe("coordinator crypto & helpers", () => {
  it("computes deterministic SHA-256 hex digest", async () => {
    const hash = await sha256Hex("hello-sharedots");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    const hash2 = await sha256Hex("hello-sharedots");
    expect(hash).toBe(hash2);
  });

  it("computes deterministic HMAC-SHA256 request signature", async () => {
    const sig1 = await computeHmacSignature("secret-1", "POST", "/api/jobs", 1700000000, "room-1");
    const sig2 = await computeHmacSignature("secret-1", "post", "/api/jobs", 1700000000, "room-1");
    expect(sig1).toMatch(/^[0-9a-f]{64}$/);
    expect(sig1).toBe(sig2);
  });

  it("formats offline network errors cleanly", () => {
    const msg = formatOfflineError("http://127.0.0.1:4000/", new Error("Failed to fetch"));
    expect(msg).toContain("Coordinator offline at http://127.0.0.1:4000");
    expect(msg).toContain("Local workspace & guardrails remain active");
  });
});

describe("coordinator HTTP client (mocked)", () => {
  it("returns online health with latency when coordinator responds 200", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ status: "ok", protocolVersion: 1 }), { status: 200 }),
    );

    const health = await checkCoordinatorHealth("http://127.0.0.1:4000");
    expect(health.online).toBe(true);
    expect(health.protocolVersion).toBe(1);
    expect(typeof health.latencyMs).toBe("number");
  });

  it("returns offline health gracefully when fetch rejects", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const health = await checkCoordinatorHealth("https://sharedots.onrender.com");
    expect(health.online).toBe(false);
    expect(health.error).toContain("Coordinator offline at https://sharedots.onrender.com");
  });

  it("creates a room and encodes a valid sd_join_ invite code", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          roomId: "room-42",
          name: "lab-mesh",
          secret: "sec-super-secret",
          createdAt: 1700000000000,
        }),
        { status: 201 },
      ),
    );

    const created = await createCoordinatorRoom("http://127.0.0.1:4000/", "lab-mesh");
    expect(created.roomId).toBe("room-42");
    expect(created.inviteCode.startsWith("sd_join_")).toBe(true);

    const decoded = decodeInviteCode(created.inviteCode);
    expect(decoded).toEqual({
      coordinatorUrl: "http://127.0.0.1:4000",
      roomId: "room-42",
      token: "sec-super-secret",
    });
  });

  it("lists and normalizes room workers", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          workers: [
            {
              workerId: "worker-abc",
              status: "online",
              capabilities: {
                hostname: "node-1",
                operatingSystem: "windows",
                architecture: "x86_64",
                cpu: { cores: 16, utilization: 12.5 },
                memory: { total: 16 * 1024 ** 3, available: 10 * 1024 ** 3 },
                supportedRuntimes: ["python", "wasm"],
                gpus: [{ model: "RTX 4070" }],
              },
              activeTaskIds: [],
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const workers = await listRoomWorkers("http://127.0.0.1:4000", "room-42");
    expect(workers).toHaveLength(1);
    expect(workers[0]).toMatchObject({
      workerId: "worker-abc",
      hostname: "node-1",
      cpuCores: 16,
      gpus: ["RTX 4070"],
    });
  });

  it("uploads script artifact and submits partitioned job", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            artifactId: "art-1",
            filename: "hello_mesh.py",
            sha256: "abc",
            sizeBytes: 42,
          }),
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            jobId: "job-99",
            name: "desktop-hello_mesh",
            status: "queued",
            runtime: "python",
            totalTasks: 4,
            completedTasks: 0,
            failedTasks: 0,
          }),
          { status: 201 },
        ),
      );

    const job = await submitWorkspaceJob({
      coordinatorUrl: "http://127.0.0.1:4000",
      roomId: "room-42",
      token: "sec-123",
      filename: "hello_mesh.py",
      code: "print('hi')",
      runtime: "python",
      partitions: 4,
      cpuLimitPct: 50,
      memLimitGb: 8,
      gpuEnabled: false,
    });

    expect(job.jobId).toBe("job-99");
    expect(job.totalTasks).toBe(4);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/artifacts/upload?filename=hello_mesh.py&shared=true");
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/api/jobs");
  });

  it("cancels a running job with signed headers", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          jobId: "job-99",
          name: "desktop-hello_mesh",
          status: "cancelled",
          runtime: "python",
          totalTasks: 4,
          completedTasks: 1,
          failedTasks: 0,
        }),
        { status: 200 },
      ),
    );

    const res = await cancelWorkspaceJob("http://127.0.0.1:4000", "room-42", "sec-123", "job-99");
    expect(res.status).toBe("cancelled");
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/jobs/job-99/cancel");
  });

  it("formats byte sizes and builds artifact download URLs", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(12 * 1024 * 1024)).toBe("12 MB");
    expect(getArtifactDownloadUrl("http://127.0.0.1:4000/", "art-123")).toBe(
      "http://127.0.0.1:4000/api/artifacts/art-123",
    );
  });

  it("uses chunked upload when artifact exceeds threshold", async () => {
    const progressMessages: string[] = [];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/artifacts/init")) {
        return new Response(JSON.stringify({ artifactId: "art-chunked-1" }), { status: 201 });
      }
      if (url.includes("/api/artifacts/art-chunked-1/chunks/")) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (url.endsWith("/api/artifacts/art-chunked-1/finalize")) {
        return new Response(
          JSON.stringify({
            artifactId: "art-chunked-1",
            filename: "dataset.zip",
            sizeBytes: 10,
            sha256: "abc",
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const payload = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const ref = await uploadWorkspaceArtifact({
      coordinatorUrl: "http://127.0.0.1:4000",
      roomId: "room-42",
      token: "sec-123",
      filename: "dataset.zip",
      bytes: payload,
      chunkThresholdBytes: 4,
      chunkSizeBytes: 4,
      onProgress: (m) => progressMessages.push(m),
    });

    expect(ref.artifactId).toBe("art-chunked-1");
    expect(progressMessages).toHaveLength(3);
    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toEqual([
      "http://127.0.0.1:4000/api/artifacts/init",
      "http://127.0.0.1:4000/api/artifacts/art-chunked-1/chunks/0",
      "http://127.0.0.1:4000/api/artifacts/art-chunked-1/chunks/1",
      "http://127.0.0.1:4000/api/artifacts/art-chunked-1/chunks/2",
      "http://127.0.0.1:4000/api/artifacts/art-chunked-1/finalize",
    ]);
  });

  it("uploads attached datasets alongside the script and wires them into task inputs", async () => {
    interface SubmittedPayload {
      spec: {
        sharedArtifacts: Array<{ filename: string }>;
        tasks: Array<{ inputs: Array<{ filename: string }> }>;
      };
    }
    let submittedBody: SubmittedPayload | undefined;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/api/artifacts/upload")) {
        const parsed = new URL(url);
        const fname = parsed.searchParams.get("filename") || "file.bin";
        return new Response(
          JSON.stringify({ artifactId: `art-${fname}`, filename: fname, sizeBytes: 16, sha256: "deadbeef" }),
          { status: 201 },
        );
      }
      if (url.endsWith("/api/jobs")) {
        submittedBody = JSON.parse(String(init?.body || "{}")) as SubmittedPayload;
        return new Response(
          JSON.stringify({
            jobId: "job-ds-1",
            name: "desktop-ml_dataset_train",
            status: "queued",
            runtime: "python",
            totalTasks: 2,
            completedTasks: 0,
            failedTasks: 0,
          }),
          { status: 201 },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const job = await submitWorkspaceJob({
      coordinatorUrl: "http://127.0.0.1:4000",
      roomId: "room-42",
      token: "sec-123",
      filename: "ml_dataset_train.py",
      code: "print('train')",
      runtime: "python",
      partitions: 2,
      cpuLimitPct: 75,
      memLimitGb: 8,
      gpuEnabled: true,
      datasets: [
        {
          name: "images_seg.zip",
          sizeBytes: 5,
          bytes: new Uint8Array([80, 75, 3, 4, 0]),
        },
      ],
    });

    expect(job.jobId).toBe("job-ds-1");
    expect(submittedBody).toBeDefined();
    const spec = submittedBody!.spec;
    expect(spec.sharedArtifacts.map((a) => a.filename)).toEqual([
      "ml_dataset_train.py",
      "images_seg.zip",
    ]);
    expect(spec.tasks[0]?.inputs.map((a) => a.filename)).toEqual([
      "ml_dataset_train.py",
      "images_seg.zip",
    ]);
  });
});

// Skipped while the live Sharedots backend server is offline.
// Remove `.skip` when testing against a live coordinator at IRL_COORDINATOR_URL.
describe.skip("IRL Coordinator Integration (skipped while backend server is offline)", () => {
  const IRL_URL = process.env.IRL_COORDINATOR_URL || "https://sharedots.onrender.com";

  it("reaches live coordinator /api/health", async () => {
    const health = await checkCoordinatorHealth(IRL_URL, 10000);
    expect(health.online).toBe(true);
  });

  it("creates a real room, generates invite code, and submits a job", async () => {
    const room = await createCoordinatorRoom(IRL_URL, "irl-desktop-smoke");
    expect(room.roomId).toBeTruthy();
    expect(room.inviteCode.startsWith("sd_join_")).toBe(true);

    const job = await submitWorkspaceJob({
      coordinatorUrl: IRL_URL,
      roomId: room.roomId,
      token: room.secret,
      filename: "irl_smoke.py",
      code: "print('irl ok')",
      runtime: "python",
      partitions: 1,
      cpuLimitPct: 50,
      memLimitGb: 4,
      gpuEnabled: false,
    });
    expect(job.jobId).toBeTruthy();
  });
});
