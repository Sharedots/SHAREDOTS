import { spawn, spawnSync } from "node:child_process";
import os from "node:os";
import { resolve } from "node:path";
import process from "node:process";

const cpuCount = Math.max(2, os.cpus().length);
const hasXdist =
  spawnSync("python", ["-c", "import xdist"], { stdio: "ignore" }).status === 0;
const vitestEntry = resolve(process.cwd(), "node_modules", "vitest", "vitest.mjs");

const SUITES = [
  {
    name: "ts",
    label: "TypeScript (Vitest)",
    command: process.execPath,
    args: [vitestEntry, "run"],
  },
  {
    name: "py",
    label: hasXdist ? "Python (pytest -n auto)" : "Python (pytest)",
    command: "python",
    args: hasXdist ? ["-m", "pytest", "-n", "auto"] : ["-m", "pytest"],
  },
  {
    name: "rs",
    label: "Rust (cargo test)",
    command: "cargo",
    args: ["test", "--manifest-path", "Cargo.toml"],
    env: {
      CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || String(cpuCount),
    },
  },
];

function runSuite(suite) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(suite.command, suite.args, {
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32" && suite.command.endsWith(".cmd"),
      env: {
        ...process.env,
        ...(suite.env || {}),
      },
    });

    const prefixLines = (chunk, target) => {
      const text = chunk.toString("utf8");
      for (const line of text.split(/\r?\n/)) {
        if (line.length > 0) {
          target.write(`[${suite.name}] ${line}\n`);
        }
      }
    };

    child.stdout.on("data", (chunk) => prefixLines(chunk, process.stdout));
    child.stderr.on("data", (chunk) => prefixLines(chunk, process.stderr));

    child.on("close", (code, signal) => {
      const durationMs = Date.now() - start;
      resolve({
        ...suite,
        code: code ?? (signal ? 1 : 0),
        durationMs,
      });
    });

    child.on("error", (err) => {
      process.stderr.write(`[${suite.name}] Failed to start: ${err.message}\n`);
      resolve({
        ...suite,
        code: 1,
        durationMs: Date.now() - start,
      });
    });
  });
}

const totalStart = Date.now();
console.log(
  `Running ${SUITES.length} test suites in parallel: ${SUITES.map((s) => s.label).join(", ")}...`,
);

const results = await Promise.all(SUITES.map(runSuite));
const totalSec = ((Date.now() - totalStart) / 1000).toFixed(2);

console.log("\n=== Parallel Test Summary ===");
for (const r of results) {
  const status = r.code === 0 ? "PASS" : `FAIL (exit ${r.code})`;
  console.log(`- ${r.label}: ${status} in ${(r.durationMs / 1000).toFixed(2)}s`);
}
console.log(`Total wall-clock time: ${totalSec}s`);

const failed = results.some((r) => r.code !== 0);
process.exit(failed ? 1 : 0);
