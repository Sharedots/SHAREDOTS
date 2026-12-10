export interface WorkspacePreset {
  id: string;
  filename: string;
  title: string;
  description: string;
  runtime: "python" | "wasm";
  defaultPartitions: number;
  code: string;
}

export const WORKSPACE_PRESETS: WorkspacePreset[] = [
  {
    id: "hello_mesh",
    filename: "hello_mesh.py",
    title: "Hello Mesh",
    description: "Partitioned Python smoke test across room workers",
    runtime: "python",
    defaultPartitions: 4,
    code: `import argparse
import json
import os
import platform

parser = argparse.ArgumentParser()
parser.add_argument("--partition", type=int, default=0)
parser.add_argument("--partitions", type=int, default=1)
args, _ = parser.parse_known_args()

result = {
    "partition": args.partition,
    "partitions": args.partitions,
    "host": platform.node(),
    "pid": os.getpid(),
    "sum": sum(i * i for i in range(args.partition * 1000, (args.partition + 1) * 1000)),
}

print(f"[partition {args.partition}/{args.partitions}] computed on {result['host']} -> sum={result['sum']}")
with open(f"output_task_{args.partition}.json", "w") as f:
    json.dump(result, f)
`,
  },
  {
    id: "monte_carlo",
    filename: "monte_carlo.py",
    title: "Monte Carlo Pi",
    description: "Distributed stochastic Pi estimation across CPU shards",
    runtime: "python",
    defaultPartitions: 4,
    code: `import argparse
import json
import random

parser = argparse.ArgumentParser()
parser.add_argument("--partition", type=int, default=0)
parser.add_argument("--partitions", type=int, default=4)
args, _ = parser.parse_known_args()

trials = 250_000
rng = random.Random(1000 + args.partition * 42)
inside = 0
for _ in range(trials):
    x, y = rng.random(), rng.random()
    if x * x + y * y <= 1.0:
        inside += 1

pi_est = 4.0 * inside / trials
print(f"[shard {args.partition}] {trials:,} trials -> pi~{pi_est:.6f}")
with open(f"output_task_{args.partition}.json", "w") as f:
    json.dump({"partition": args.partition, "trials": trials, "inside": inside, "pi": pi_est}, f)
`,
  },
  {
    id: "matrix_shard",
    filename: "matrix_shard.py",
    title: "Matrix Block Dot",
    description: "Row-sharded matrix workload with NumPy fallback",
    runtime: "python",
    defaultPartitions: 2,
    code: `import argparse
import json
import time

parser = argparse.ArgumentParser()
parser.add_argument("--partition", type=int, default=0)
parser.add_argument("--partitions", type=int, default=2)
args, _ = parser.parse_known_args()

t0 = time.perf_counter()
size = 128
rows = max(1, size // args.partitions)
checksum = 0.0
for r in range(rows):
    for c in range(size):
        checksum += ((r + args.partition * rows) * 0.01) * (c * 0.02)

elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
print(f"[matrix shard {args.partition}] {rows}x{size} checksum={checksum:.3f} in {elapsed_ms}ms")
with open(f"output_task_{args.partition}.json", "w") as f:
    json.dump({"partition": args.partition, "checksum": checksum, "elapsed_ms": elapsed_ms}, f)
`,
  },
  {
    id: "dataset_ml_train",
    filename: "ml_dataset_train.py",
    title: "Dataset / Image ML",
    description: "Shard attached datasets (.zip images, .csv, .npy) across room workers",
    runtime: "python",
    defaultPartitions: 2,
    code: `import argparse
import glob
import json
import os
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument("--partition", type=int, default=0)
parser.add_argument("--partitions", type=int, default=2)
args, _ = parser.parse_known_args()

input_root = "inputs"
extracted_root = os.path.join(input_root, "_extracted")
if os.path.isdir(input_root):
    for name in sorted(os.listdir(input_root)):
        if name.lower().endswith(".zip"):
            os.makedirs(extracted_root, exist_ok=True)
            with zipfile.ZipFile(os.path.join(input_root, name), "r") as zf:
                zf.extractall(extracted_root)

all_files = sorted(
    p for p in glob.glob(os.path.join(input_root, "**", "*"), recursive=True)
    if os.path.isfile(p) and not p.lower().endswith(".zip")
)
shard_files = [p for idx, p in enumerate(all_files) if idx % args.partitions == args.partition]
total_bytes = sum(os.path.getsize(p) for p in shard_files)

print(f"[ml-shard {args.partition}/{args.partitions}] {len(shard_files)}/{len(all_files)} files ({total_bytes} bytes)")
with open(f"output_task_{args.partition}.json", "w") as f:
    json.dump({
        "partition": args.partition,
        "partitions": args.partitions,
        "total_dataset_files": len(all_files),
        "shard_file_count": len(shard_files),
        "shard_bytes": total_bytes,
        "sample_files": shard_files[:10],
    }, f)
`,
  },
];
