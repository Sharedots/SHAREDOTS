import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../App";

async function enterStandalone(user: ReturnType<typeof userEvent.setup>) {
  const btn = await screen.findByRole(
    "button",
    { name: /^Open Workspace$/i },
    { timeout: 3000 },
  );
  await user.click(btn);
}

describe("Sharedots Desktop App", () => {
  it("shows animated loader then shrinks logo to top with Join Room and Create Room", async () => {
    render(<App />);
    expect(screen.getByText("Sharedots")).toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.getByText(/Join or create a compute room\./i)).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getByRole("button", { name: /Join Room/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create Room/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Open Workspace$/i })).toBeInTheDocument();
  });

  it("renders header, tabs, and probes host hardware on startup", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    expect(screen.getByText("Sharedots Desktop")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Workspace/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Mesh & Node/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Telemetry/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Python 3\.12/i)).toBeInTheDocument();
    });
  });

  it("switches smoothly between Workspace, Mesh & Node, and Telemetry tabs", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    // Default is Workspace IDE
    expect(screen.getByLabelText("Workspace code editor")).toBeInTheDocument();

    // Switch to Mesh & Node
    await user.click(screen.getByRole("tab", { name: /Mesh & Node/i }));
    expect(screen.getByText(/Room Hub & Connection/i)).toBeInTheDocument();
    expect(screen.getByText(/Contribution Guardrails/i)).toBeInTheDocument();

    // Switch to Telemetry
    await user.click(screen.getByRole("tab", { name: /Telemetry/i }));
    expect(screen.getByText(/Live Node Telemetry/i)).toBeInTheDocument();
    expect(screen.getByText(/Node Activity/i)).toBeInTheDocument();
  });

  it("supports preset switching, filename editing, and Tab indentation in Workspace IDE", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    await user.click(screen.getByRole("button", { name: "Monte Carlo Pi" }));
    expect(screen.getByLabelText("Script filename")).toHaveValue("monte_carlo.py");

    const editor = screen.getByLabelText("Workspace code editor") as HTMLTextAreaElement;
    expect(editor.value).toContain("pi_est");

    // Test Tab key inserts 4 spaces
    editor.focus();
    editor.setSelectionRange(0, 0);
    fireEvent.keyDown(editor, { key: "Tab", code: "Tab" });
    await waitFor(() => {
      expect((screen.getByLabelText("Workspace code editor") as HTMLTextAreaElement).value.startsWith("    ")).toBe(
        true,
      );
    });
  });

  it("shows clear message when running a job with no room connected", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    await user.click(screen.getByRole("button", { name: /Run on Room/i }));
    await waitFor(() => {
      expect(screen.getByText(/No active room\. Create or join a room/i)).toBeInTheDocument();
    });
  });

  it("creates a room, generates invite code, and dispatches a workspace job (mocked coordinator)", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/rooms")) {
        return new Response(
          JSON.stringify({
            roomId: "room-77",
            name: "test-room",
            secret: "sec-77",
            createdAt: Date.now(),
          }),
          { status: 201 },
        );
      }
      if (url.endsWith("/api/health")) {
        return new Response(JSON.stringify({ status: "ok", protocolVersion: 1 }), { status: 200 });
      }
      if (url.includes("/api/workers")) {
        return new Response(JSON.stringify({ workers: [] }), { status: 200 });
      }
      if (url.includes("/api/artifacts/upload")) {
        return new Response(
          JSON.stringify({ artifactId: "art-77", filename: "hello_mesh.py", sha256: "00", sizeBytes: 10 }),
          { status: 201 },
        );
      }
      if (url.endsWith("/api/jobs")) {
        return new Response(
          JSON.stringify({
            jobId: "job-77",
            name: "desktop-hello_mesh",
            status: "queued",
            runtime: "python",
            totalTasks: 4,
            completedTasks: 0,
            failedTasks: 0,
          }),
          { status: 201 },
        );
      }
      if (url.includes("/api/jobs/job-77/logs")) {
        return new Response(JSON.stringify({ logs: [] }), { status: 200 });
      }
      if (url.includes("/api/jobs/job-77")) {
        return new Response(
          JSON.stringify({
            jobId: "job-77",
            name: "desktop-hello_mesh",
            status: "completed",
            runtime: "python",
            totalTasks: 4,
            completedTasks: 4,
            failedTasks: 0,
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    });

    render(<App />);
    await enterStandalone(user);

    // Open Mesh & Node -> Create Room
    await user.click(screen.getByRole("tab", { name: /Mesh & Node/i }));
    await user.click(screen.getByRole("button", { name: "Create Room" }));
    await user.click(screen.getByRole("button", { name: /Create Room & Generate Invite/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/#room-77/i).length).toBeGreaterThan(0);
    });

    // Switch back to Workspace and run job
    await user.click(screen.getByRole("tab", { name: /Workspace/i }));
    await user.click(screen.getByRole("button", { name: /Run on Room/i }));

    await waitFor(() => {
      expect(screen.getByText(/Dispatched job job-77/i)).toBeInTheDocument();
    });
  });

  it("handles offline coordinator gracefully when creating a room", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    render(<App />);
    await enterStandalone(user);
    await user.click(screen.getByRole("tab", { name: /Mesh & Node/i }));
    await user.click(screen.getByRole("button", { name: "Create Room" }));
    await user.click(screen.getByRole("button", { name: /Create Room & Generate Invite/i }));

    await waitFor(() => {
      expect(screen.getByText(/Coordinator offline at http:\/\/127\.0\.0\.1:4000/i)).toBeInTheDocument();
    });
  });

  it("updates CPU presets, RAM slider, and GPU toggle in Resource Guardrails", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    await user.click(screen.getByRole("tab", { name: /Mesh & Node/i }));
    await user.click(screen.getByRole("button", { name: /75%/i }));

    expect(screen.getByText(/Limits: 75% CPU/i)).toBeInTheDocument();

    const gpuBtn = screen.getByRole("button", { pressed: false });
    await user.click(gpuBtn);
    expect(screen.getByText(/GPU On/i)).toBeInTheDocument();
  });

  it("previews decoded sd_join_ invite code payload before connecting", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    await user.click(screen.getByRole("tab", { name: /Mesh & Node/i }));
    const input = screen.getByPlaceholderText(/sd_join_/i);
    await user.type(
      input,
      "sd_join_eyJjIjoiaHR0cDovLzEyNy4wLjAuMTo0MDAwIiwiciI6InJvb20tMSIsInQiOiJzZWMtMSJ9",
    );

    expect(screen.getByText(/Verified Invite Payload/i)).toBeInTheDocument();
    expect(screen.getByText("room-1")).toBeInTheDocument();
  });

  it("creates room from launcher, shifts theme to connected, and confirms before exiting room", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/rooms")) {
        return new Response(
          JSON.stringify({
            roomId: "room-88",
            name: "emerald-room",
            secret: "sec-88",
            createdAt: Date.now(),
          }),
          { status: 201 },
        );
      }
      if (url.endsWith("/api/health")) {
        return new Response(JSON.stringify({ status: "ok", protocolVersion: 1 }), { status: 200 });
      }
      if (url.includes("/api/workers")) {
        return new Response(JSON.stringify({ workers: [] }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    });

    const { container } = render(<App />);
    const createChoice = await screen.findByRole(
      "button",
      { name: /Create Room/i },
      { timeout: 3000 },
    );
    await user.click(createChoice);
    await user.click(screen.getByRole("button", { name: /Create & Enter/i }));

    await waitFor(() => {
      expect(container.querySelector(".sd-shell")).toHaveAttribute("data-room-state", "connected");
    });
    expect(screen.getByText("LIVE MESH")).toBeInTheDocument();
    expect(screen.getByText(/Mesh Connected · #room-88/i)).toBeInTheDocument();

    // Clicking Leave opens confirmation popup instead of disconnecting immediately
    await user.click(screen.getByRole("button", { name: /Leave/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Exit Compute Room\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to exit/i)).toBeInTheDocument();

    // Cancel keeps user in room
    await user.click(screen.getByRole("button", { name: /Stay in Room/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("LIVE MESH")).toBeInTheDocument();

    // Confirm exit returns to launcher
    await user.click(screen.getByRole("button", { name: /Leave/i }));
    await user.click(screen.getByRole("button", { name: /Yes, Exit Room/i }));
    await waitFor(() => {
      expect(screen.getByText(/Join or create a compute room\./i)).toBeInTheDocument();
    });
  });

  it("renders VS Code-style Explorer, Output/Results panel, and status bar", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    expect(screen.getByText("Explorer")).toBeInTheDocument();
    expect(screen.getByText("Scripts")).toBeInTheDocument();
    expect(screen.getByText("inputs/")).toBeInTheDocument();
    expect(screen.getByText("Ln 1, Col 1")).toBeInTheDocument();
    expect(screen.getByText("UTF-8")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Results/i }));
    expect(screen.getByText(/No aggregated result yet\./i)).toBeInTheDocument();

    await user.click(screen.getByTitle("Toggle Explorer"));
    expect(screen.queryByText("Explorer")).not.toBeInTheDocument();
  });

  it("supports Dataset / Image ML preset and attaching/removing dataset files in Workspace IDE", async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterStandalone(user);

    await user.click(screen.getByRole("button", { name: "Dataset / Image ML" }));
    expect(screen.getByLabelText("Script filename")).toHaveValue("ml_dataset_train.py");
    expect((screen.getByLabelText("Workspace code editor") as HTMLTextAreaElement).value).toContain(
      "zipfile.ZipFile",
    );

    const fileInput = screen.getByLabelText("Attach dataset files") as HTMLInputElement;
    const csvFile = new File(["col1,col2\n1,2\n"], "train_labels.csv", { type: "text/csv" });
    Object.defineProperty(csvFile, "arrayBuffer", {
      value: async () => new TextEncoder().encode("col1,col2\n1,2\n").buffer,
    });
    const zipFile = new File([new Uint8Array([80, 75, 3, 4])], "seg_masks.zip", {
      type: "application/zip",
    });
    Object.defineProperty(zipFile, "arrayBuffer", {
      value: async () => new Uint8Array([80, 75, 3, 4]).buffer,
    });

    await user.upload(fileInput, [csvFile, zipFile]);

    await waitFor(() => {
      expect(screen.getByText("train_labels.csv")).toBeInTheDocument();
      expect(screen.getByText("seg_masks.zip")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Remove train_labels.csv" }));
    expect(screen.queryByText("train_labels.csv")).not.toBeInTheDocument();
    expect(screen.getByText("seg_masks.zip")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText("seg_masks.zip")).not.toBeInTheDocument();
  });
});
