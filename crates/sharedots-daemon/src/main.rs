use anyhow::Result;
use clap::Parser;
use sharedots_daemon::daemon;
use sharedots_daemon::hardware::discover_capabilities;
use sharedots_daemon::protocol::WorkerLimits;
use sharedots_daemon::worker::{load_or_create_worker_id, WorkerConfig};
use std::path::PathBuf;
use tracing_subscriber::EnvFilter;

#[derive(Parser, Debug)]
#[command(name = "sharedots-daemon", version, about = "Sharedots background compute worker daemon")]
struct Cli {
    /// Print local hardware, Python, Wasmtime, and container runtime diagnostics and exit
    #[arg(long, default_value_t = false)]
    doctor: bool,

    /// Coordinator base URL (e.g. https://sharedots.onrender.com or http://localhost:4000)
    #[arg(long, env = "SHAREDOTS_COORDINATOR", default_value = "https://sharedots.onrender.com")]
    coordinator: String,

    /// Room ID to join
    #[arg(long, env = "SHAREDOTS_ROOM_ID", required_unless_present = "doctor")]
    room_id: Option<String>,

    /// Room secret / authentication token
    #[arg(long, env = "SHAREDOTS_TOKEN", required_unless_present = "doctor")]
    token: Option<String>,

    /// Directory for persistent worker state (stable worker ID)
    #[arg(long, env = "SHAREDOTS_STATE_DIR", default_value = ".sharedots/state")]
    state_dir: PathBuf,

    /// Directory for ephemeral per-task workspaces and artifact cache
    #[arg(long, env = "SHAREDOTS_WORK_DIR", default_value = ".sharedots/work")]
    work_dir: PathBuf,

    /// Maximum percentage of host CPU cores to contribute (1-100)
    #[arg(long, env = "SHAREDOTS_CPU_LIMIT")]
    cpu_limit: Option<f64>,

    /// Maximum host memory to contribute in MiB
    #[arg(long, env = "SHAREDOTS_MEMORY_LIMIT")]
    memory_limit: Option<u64>,

    /// Maximum local content-addressed artifact cache size in MiB (LRU eviction)
    #[arg(long, env = "SHAREDOTS_CACHE_MAX_MB", default_value_t = 2048)]
    cache_max_mb: u64,

    /// Explicitly opt-in to contributing GPU resources
    #[arg(long, env = "SHAREDOTS_GPU", default_value_t = false)]
    gpu: bool,

    /// Heartbeat interval in seconds
    #[arg(long, env = "SHAREDOTS_HEARTBEAT_SEC", default_value_t = 5)]
    heartbeat_interval_sec: u64,

    /// Optional explicit worker ID override
    #[arg(long, env = "SHAREDOTS_WORKER_ID")]
    worker_id: Option<String>,
}

fn normalize_path(path: PathBuf) -> PathBuf {
    let abs = if path.is_absolute() {
        path
    } else {
        std::env::current_dir()
            .map(|cwd| cwd.join(&path))
            .unwrap_or(path)
    };
    let canonical = std::fs::canonicalize(&abs).unwrap_or(abs);
    let s = canonical.to_string_lossy();
    if let Some(stripped) = s.strip_prefix(r"\\?\") {
        PathBuf::from(stripped)
    } else {
        canonical
    }
}

#[tokio::main]
async fn main() -> Result<()> {
    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    tracing_subscriber::fmt()
        .with_env_filter(filter)
        .with_target(false)
        .init();

    let cli = Cli::parse();
    let work_dir = normalize_path(cli.work_dir);
    let state_dir = normalize_path(cli.state_dir);
    let worker_id = load_or_create_worker_id(&state_dir, cli.worker_id)?;
    let cache_dir = work_dir.join("cache");

    if cli.doctor {
        let limits = WorkerLimits {
            cpu_limit_percent: cli.cpu_limit,
            memory_limit_bytes: cli.memory_limit.map(|mb| mb * 1024 * 1024),
            gpu_enabled: cli.gpu,
        };
        let (caps, hw) = discover_capabilities(&worker_id, limits, "doctor", true);
        println!("Sharedots Daemon Doctor");
        println!("  Worker ID : {}", caps.worker_id);
        println!(
            "  Host      : {} ({}/{})",
            caps.hostname, caps.operating_system, caps.architecture
        );
        println!("  CPU       : {} cores ({})", caps.cpu.cores, caps.cpu.model);
        println!(
            "  Memory    : {:.2} GiB total / {:.2} GiB available",
            caps.memory.total as f64 / (1024.0 * 1024.0 * 1024.0),
            caps.memory.available as f64 / (1024.0 * 1024.0 * 1024.0)
        );
        println!(
            "  Python    : {}",
            hw.python_executable
                .as_ref()
                .map(|p| format!(
                    "{} (py {}, numpy {})",
                    p.display(),
                    hw.python_version.as_deref().unwrap_or("?"),
                    hw.numpy_version.as_deref().unwrap_or("?")
                ))
                .unwrap_or_else(|| "not detected (NumPy required)".to_string())
        );
        println!(
            "  Container : {}",
            hw.container_runtime
                .as_ref()
                .map(|c| c.binary.clone())
                .unwrap_or_else(|| "not detected".to_string())
        );
        println!("  Wasmtime  : enabled (WASI)");
        println!("  GPUs      : {}", if caps.gpus.is_empty() { "none".to_string() } else { format!("{} detected", caps.gpus.len()) });
        return Ok(());
    }

    let config = WorkerConfig {
        worker_id,
        coordinator_url: cli.coordinator,
        room_id: cli.room_id.unwrap_or_default(),
        room_secret: cli.token.unwrap_or_default(),
        state_dir,
        work_dir,
        cache_dir,
        cpu_limit_percent: cli.cpu_limit,
        memory_limit_bytes: cli.memory_limit.map(|mb| mb * 1024 * 1024),
        cache_max_bytes: cli.cache_max_mb.max(64) * 1024 * 1024,
        gpu_enabled: cli.gpu,
        heartbeat_interval_sec: cli.heartbeat_interval_sec,
    };

    daemon::run_daemon(config).await
}
