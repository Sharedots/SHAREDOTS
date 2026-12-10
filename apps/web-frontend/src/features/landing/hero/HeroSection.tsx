"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/lib/routes";

const STACK_ITEMS = [
  { label: "Rust + Tokio" },
  { label: "Wasmtime WASI" },
  { label: "Python @remote" },
  { label: "OCI Containers" },
  { label: "WebGPU" },
  { label: "MessagePack" },
  { label: "SQLite WAL" },
  { label: "Remote-Dots 60fps" },
  { label: "Tauri Desktop" },
  { label: "HMAC-SHA256" },
] as const;

export default function HeroSection() {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setRevealed(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const lineClass = revealed ? "hero-line is-in" : "hero-line";

  return (
    <section className="hero-section">
      <div className="hero-bg">
        <canvas id="heroCanvas" aria-hidden="true" />
        <div className="hero-tint" id="heroTint" aria-hidden="true" />
      </div>

      <div className="hero-main">
        <div className="hero-content">
          <div className="announce-pill counter-pill">
            <span className="pill-badge">
              <span className="badge-dot pulse" />
              Live Mesh
            </span>
            <span className="counter-text">
              <span
                className="counter-value"
                id="heroCounter"
                data-hours="12450000"
                data-anchor="2026-11-29T00:00:00Z"
                data-rate="0.58"
              >
                12,450,000
              </span>{" "}
              distributed tasks orchestrated across nodes
            </span>
          </div>

          <h1
            className="hero-headline is-split"
            id="heroHeadline"
            data-ab-flag="homepage-hero-headline"
            data-react-hero="1"
          >
            <span className={lineClass} style={{ ["--i" as string]: 0 }}>
              Pool idle compute across every
            </span>
            <span className={lineClass} style={{ ["--i" as string]: 1 }}>
              machine in your mesh
            </span>
          </h1>

          <p className="hero-sub is-split">
            <span className={lineClass} style={{ ["--i" as string]: 2 }}>
              Sharedots turns laptops, workstations, and cloud nodes into one distributed compute
              cluster—execute Python, WASM, and OCI workloads from a single SDK and stream 60fps
              P2P desktops with Remote-Dots.
            </span>
          </p>

          <div className="hero-actions" id="get-started">
            <Link href={APP_ROUTES.dashboard} className="btn btn-primary btn-md" data-ph-cta="hero-get-started">
              <span className="btn-text-wrapper">
                <span className="btn-text">Open Dashboard</span>
                <span className="btn-text-clone">Open Dashboard</span>
              </span>
            </Link>
            <Link href={APP_ROUTES.howItWorks} className="btn btn-secondary btn-md">
              <span className="btn-text-wrapper">
                <span className="btn-text">Remote Suite</span>
                <span className="btn-text-clone">Remote Suite</span>
              </span>
            </Link>
            <a href="#hiwSection" className="btn btn-secondary btn-md">
              <span className="btn-text-wrapper">
                <span className="btn-text">See how it works</span>
                <span className="btn-text-clone">See how it works</span>
              </span>
            </a>
            <a
              href="https://github.com/Sharedots/SHAREDOTS/raw/main/compiled-apps/desktop/windows-x64/Sharedots-Desktop_0.1.0_x64_en-US.msi"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-md"
              data-ph-cta="hero-download-windows"
            >
              <span className="btn-text-wrapper">
                <span className="btn-text">Download Windows App</span>
                <span className="btn-text-clone">Download Windows App</span>
              </span>
            </a>
          </div>

          <a href="#hiwSection" className="hero-scroll-cue">
            <span className="hero-scroll-cue__label">Explore</span>
            <span className="hero-scroll-cue__line" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Core Stack & Runtime Belt */}
      <div className="logo-belt reveal is-visible">
        <div className="logo-belt-label">
          Built on battle-tested open-source runtimes for distributed compute &amp; P2P remote mesh workflows
        </div>
        <div className="logo-belt-rows">
          <div className="logo-belt-track">
            <div className="logo-belt-set">
              {STACK_ITEMS.map((item) => (
                <div className="logo-belt-item" key={item.label}>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs font-mono tracking-wide text-zinc-300 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#947afc]" aria-hidden="true" />
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="logo-belt-set" aria-hidden="true">
              {STACK_ITEMS.map((item) => (
                <div className="logo-belt-item" key={`${item.label}-dup`}>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs font-mono tracking-wide text-zinc-300 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#947afc]" aria-hidden="true" />
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
