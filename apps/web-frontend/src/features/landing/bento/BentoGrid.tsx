'use client';

import React from 'react';
import { APP_ROUTES } from '@/lib/routes';

const bentoHtml = `<section class="white-section">

    <!-- Differentiation Grid -->
    <div id="features" class="features-section reveal">
      <div class="section-header">
        <div class="tag-label">
          <span class="tag-indicator"></span>
          <span class="tag-text">Platform</span>
        </div>
        <h2 class="section-heading">Why teams build on Sharedots</h2>
        <p class="section-subtitle">Turn heterogeneous machines into a fault-tolerant compute mesh.<br>Built with Rust, TypeScript, and Python for low-latency orchestration and zero-hassle scaling.</p>
      </div>
      <div class="wg-grid">
        <div class="wg-row">
          <div class="wg-card wg-card--languages wg-card--sm" data-bento-detail="languages">
            <div class="wg-card-visual" aria-hidden="true">
              <svg viewBox="0 0 420 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs>
                  <radialGradient id="sd-rt-glow" cx="50%" cy="62%" r="55%">
                    <stop offset="0%" stop-color="#947afc" stop-opacity="0.24"/>
                    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect width="420" height="300" fill="url(#sd-rt-glow)"/>
                <g opacity="0.34" font-family="'Geist Mono', ui-monospace, monospace" font-size="13" fill="#a1a1aa">
                  <rect x="26" y="132" width="128" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.14"/>
                  <text x="90" y="153" text-anchor="middle">OCI Container</text>
                  <rect x="256" y="128" width="132" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.14"/>
                  <text x="322" y="149" text-anchor="middle">Rust Worker</text>
                  <rect x="-12" y="182" width="110" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.12"/>
                  <text x="43" y="203" text-anchor="middle">WebGPU</text>
                  <rect x="308" y="182" width="120" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.12"/>
                  <text x="368" y="203" text-anchor="middle">NumPy .npy</text>
                  <rect x="44" y="232" width="142" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.14"/>
                  <text x="115" y="253" text-anchor="middle">Wasmtime WASI</text>
                  <rect x="218" y="232" width="124" height="34" rx="17" fill="#0d0d0f" stroke="#ffffff" stroke-opacity="0.14"/>
                  <text x="280" y="253" text-anchor="middle">cloudpickle</text>
                </g>
                <g>
                  <rect x="112" y="176" width="196" height="44" rx="22" fill="#14131a" stroke="#947afc" stroke-opacity="0.6" stroke-width="1.2"/>
                  <circle cx="138" cy="198" r="9" fill="#947afc" fill-opacity="0.18" stroke="#947afc" stroke-opacity="0.7"/>
                  <path d="M135 198h6M138 195v6" stroke="#c4b5fd" stroke-width="1.5" stroke-linecap="round"/>
                  <text x="220" y="203" text-anchor="middle" font-family="'Suisse Intl', sans-serif" font-size="14.5" font-weight="600" fill="#ffffff">Python @remote</text>
                </g>
              </svg>
            </div>
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconSandbox.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Multi-runtime execution out of the box</span>
            </h3>
            <p class="wg-card__sub">
              Run Python/NumPy closures via cloudpickle, fuel-metered Wasmtime WASI modules, or OCI containers across Windows, Linux, and macOS workers.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--accuracy wg-card--lg" data-bento-detail="accuracy">
            <div class="wg-card-visual" aria-hidden="true">
              <svg viewBox="0 0 640 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs>
                  <radialGradient id="sd-ft-glow" cx="50%" cy="55%" r="55%">
                    <stop offset="0%" stop-color="#947afc" stop-opacity="0.18"/>
                    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                  </radialGradient>
                  <linearGradient id="sd-ft-tile" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#27272a" stop-opacity="0.9"/>
                    <stop offset="100%" stop-color="#111114" stop-opacity="0.96"/>
                  </linearGradient>
                </defs>
                <rect width="640" height="300" fill="url(#sd-ft-glow)"/>
                <path d="M-20 96 C 180 175, 460 175, 660 96" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/>
                <path d="M-20 245 C 180 185, 460 185, 660 245" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>
                <rect x="235" y="102" width="170" height="148" rx="26" fill="url(#sd-ft-tile)" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.2"/>
                <circle cx="258" cy="126" r="10" fill="#09090b" stroke="#947afc" stroke-opacity="0.8"/>
                <circle cx="258" cy="126" r="4" fill="#947afc"/>
                <text x="320" y="176" text-anchor="middle" font-family="'Suisse Intl', sans-serif" font-size="38" font-weight="700" fill="#e4e4e7" letter-spacing="-0.03em">15s</text>
                <text x="320" y="204" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="12.5" fill="#a1a1aa">auto-requeue</text>
                <text x="320" y="224" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" fill="#947afc">SIGKILL SAFE</text>
              </svg>
            </div>
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconApiAggregate.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Fault tolerance that recovers automatically</span>
            </h3>
            <p class="wg-card__sub">
              15-second heartbeat watchdogs, atomic resource reservations, and automatic task re-queuing on worker SIGKILL keep distributed batches running even when nodes drop.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
        <div class="wg-row">
          <div class="wg-card wg-card--audio wg-card--lg" data-bento-detail="audio-intelligence">
            <div class="wg-card-visual" aria-hidden="true">
              <svg viewBox="0 0 640 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs>
                  <radialGradient id="sd-art-glow" cx="76%" cy="84%" r="60%">
                    <stop offset="0%" stop-color="#947afc" stop-opacity="0.45"/>
                    <stop offset="55%" stop-color="#6d28d9" stop-opacity="0.14"/>
                    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect width="640" height="300" fill="url(#sd-art-glow)"/>
                <g>
                  <rect x="118" y="116" width="320" height="74" rx="16" fill="#09090d" fill-opacity="0.92" stroke="#947afc" stroke-opacity="0.4"/>
                  <text x="142" y="142" font-family="'Geist Mono', ui-monospace, monospace" font-size="10.5" fill="#c4b5fd" letter-spacing="0.1em">SHA-256 · HTTP RANGE</text>
                  <text x="142" y="168" font-family="'Geist Mono', ui-monospace, monospace" font-size="14" fill="#f4f4f5">tensor_shard_04.npy · 128 MB</text>
                </g>
                <g>
                  <rect x="214" y="198" width="320" height="74" rx="16" fill="#0c0b12" fill-opacity="0.95" stroke="#ffffff" stroke-opacity="0.18"/>
                  <text x="238" y="224" font-family="'Geist Mono', ui-monospace, monospace" font-size="10.5" fill="#a1a1aa" letter-spacing="0.1em">LRU DISK CACHE</text>
                  <text x="238" y="250" font-family="'Geist Mono', ui-monospace, monospace" font-size="14" fill="#e4e4e7">sha256:9f82…c4a1 · HIT (0 ms)</text>
                </g>
              </svg>
            </div>
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Folders & Files/IconFiles.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Chunked artifact plane &amp; SHA-256 cache</span>
            </h3>
            <p class="wg-card__sub">
              Large tensors and datasets stream over chunked HTTP with Range resume instead of clogging WebSockets. Content-addressed LRU disk caching makes repeated runs instant.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--infra wg-card--sm" data-bento-detail="infrastructure">
            <div class="wg-card-visual" aria-hidden="true">
              <svg viewBox="0 0 420 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs>
                  <radialGradient id="sd-guard-glow" cx="50%" cy="65%" r="55%">
                    <stop offset="0%" stop-color="#947afc" stop-opacity="0.2"/>
                    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect width="420" height="300" fill="url(#sd-guard-glow)"/>
                <rect x="135" y="128" width="150" height="122" rx="24" fill="#0d0d10" stroke="#ffffff" stroke-opacity="0.14"/>
                <path d="M210 156l30 12v22c0 19-12.8 35.4-30 41-17.2-5.6-30-22-30-41v-22l30-12z" fill="#947afc" fill-opacity="0.14" stroke="#e4e4e7" stroke-width="2" stroke-linejoin="round"/>
                <path d="M198 190l8 8 16-16" stroke="#947afc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                <text x="210" y="274" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11.5" fill="#a1a1aa">--cpu-limit · RLIMIT_AS</text>
              </svg>
            </div>
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Security/IconShieldCheck.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Strict host resource guards</span>
            </h3>
            <p class="wg-card__sub">
              Contribute idle compute safely on shared workstations. Enforce --cpu-limit, --memory-limit, and --cache-max-mb with scrubbed subprocess environments.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
        <div class="wg-row wg-row--full">
          <div class="wg-card wg-card--integrations wg-card--full" data-bento-detail="integrations">
            <div class="wg-card-visual" aria-hidden="true">
              <svg viewBox="0 0 1100 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs>
                  <radialGradient id="sd-mesh-glow" cx="55%" cy="62%" r="52%">
                    <stop offset="0%" stop-color="#947afc" stop-opacity="0.22"/>
                    <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect width="1100" height="320" fill="url(#sd-mesh-glow)"/>
                <path d="M310 218 H465 M635 218 H790" stroke="#947afc" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="5 5"/>
                <circle cx="388" cy="218" r="3.5" fill="#c4b5fd"/>
                <circle cx="712" cy="218" r="3.5" fill="#c4b5fd"/>
                <g>
                  <rect x="120" y="184" width="190" height="68" rx="16" fill="#0d0d11" stroke="#ffffff" stroke-opacity="0.16"/>
                  <text x="215" y="213" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" fill="#a1a1aa">CLIENT SDK</text>
                  <text x="215" y="235" text-anchor="middle" font-family="'Suisse Intl', sans-serif" font-size="14" font-weight="600" fill="#ffffff">Python / TypeScript</text>
                </g>
                <g>
                  <rect x="465" y="178" width="170" height="80" rx="18" fill="#13111c" stroke="#947afc" stroke-opacity="0.65" stroke-width="1.4"/>
                  <text x="550" y="210" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" fill="#c4b5fd">CONTROL PLANE</text>
                  <text x="550" y="234" text-anchor="middle" font-family="'Suisse Intl', sans-serif" font-size="15" font-weight="600" fill="#ffffff">Coordinator</text>
                </g>
                <g>
                  <rect x="790" y="184" width="210" height="68" rx="16" fill="#0d0d11" stroke="#ffffff" stroke-opacity="0.16"/>
                  <text x="895" y="213" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" fill="#a1a1aa">EXECUTION MESH</text>
                  <text x="895" y="235" text-anchor="middle" font-family="'Suisse Intl', sans-serif" font-size="14" font-weight="600" fill="#ffffff">Rust + WASI Workers</text>
                </g>
              </svg>
            </div>
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconApiConnection.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>One mesh, from CLI to Desktop IDE</span>
            </h3>
            <p class="wg-card__sub">
              Orchestrate jobs via the Python @remote or TypeScript SDK, inspect live topology in the Ink TUI or Next.js Dashboard, and run sharded workloads from the Desktop IDE.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
      </div>
    </div>

    <!-- Comparison -->
    <div class="comparison-section reveal">
      <div class="comparison-header">
        <div class="tag-label">
          <span class="tag-indicator"></span>
          <span class="tag-text">Comparison</span>
        </div>
        <h2 class="comparison-heading">See the difference, at a glance</h2>
        <p class="comparison-subtitle">Compare Sharedots across key capabilities for distributed compute and remote mesh workflows.</p>
      </div>
      <div class="comparison-table-container" role="region" aria-label="Product comparison by feature and provider">
        <div class="comparison-sharedots-focus">
          <div class="comparison-table-clip">
          <div class="comparison-table">
            <div class="table-row header">
              <div class="table-cell feature-col" role="columnheader" aria-label="Feature">
                <span class="header-text header-text--duo"><span class="ht-desktop">Feature</span><span class="ht-mob" aria-hidden="true"><img class="ct-feature-ico" src="/icons/Layout/IconLayoutColumn.svg" width="16" height="16" alt="" role="presentation" decoding="async" loading="lazy"></span></span>
              </div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" role="columnheader" aria-label="Sharedots">
                <span class="header-text header-text--duo accent"><span class="ht-desktop">Sharedots</span><span class="ht-mob" aria-hidden="true">Sharedots</span></span>
              </div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" role="columnheader" aria-label="Manual SSH">
                <span class="header-text header-text--duo"><span class="ht-desktop">Manual SSH</span><span class="ht-mob" aria-hidden="true">SSH</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Cloud VMs">
                <span class="header-text header-text--duo"><span class="ht-desktop">Cloud VMs</span><span class="ht-mob" aria-hidden="true">Cloud</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Legacy Queues">
                <span class="header-text header-text--duo"><span class="ht-desktop">Legacy Queues</span><span class="ht-mob" aria-hidden="true">Queues</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Single Host">
                <span class="header-text header-text--duo"><span class="ht-desktop">Single Host</span><span class="ht-mob" aria-hidden="true">Local</span></span>
              </div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">1-command QR &amp; invite join</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Rust daemon + resource guards</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Python @remote + WASM + OCI</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="40%"><span class="ct-val-duo"><span class="ct-desktop">40%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">40%</span></span></span></div>
              <div class="table-cell" title="50%"><span class="ct-val-duo"><span class="ct-desktop">50%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">50%</span></span></span></div>
              <div class="table-cell" title="30%"><span class="ct-val-duo"><span class="ct-desktop">30%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">30%</span></span></span></div>
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Binary MsgPack WebSocket plane</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">SHA-256 LRU artifact cache</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Paid storage ($)"><span class="ct-val-duo"><span class="ct-desktop">Paid ($)</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--money" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Automatic SIGKILL task recovery</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="Manual"><span class="ct-val-duo"><span class="ct-desktop">Manual</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Limited"><span class="ct-val-duo"><span class="ct-desktop">Limited</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">VS Code-style Desktop IDE</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Ink TUI + Live Web Dashboard</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Row-block .npy matrix merging</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="DIY scripts"><span class="ct-val-duo"><span class="ct-desktop">DIY scripts</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Zero-trust signing &amp; isolation</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell cell-sm" title="HMAC-SHA256, WASI, RLIMIT_AS"><span class="ct-val-duo"><span class="ct-desktop">HMAC-SHA256, WASI, RLIMIT</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--shield" aria-hidden="true"></span></span></span></div>
              <div class="comparison-m-others" role="presentation">
                <div class="table-cell cell-sm" title="Self-managed"><span class="ct-val-duo"><span class="ct-desktop">Self-managed</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Cloud IAM"><span class="ct-val-duo"><span class="ct-desktop">Cloud IAM</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Unconfined"><span class="ct-val-duo"><span class="ct-desktop">Unconfined</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--x" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Host OS"><span class="ct-val-duo"><span class="ct-desktop">Host OS</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              </div>
            </div>
            </div>
          </div>
          <div class="comparison-table-fade"></div>
        </div>
        </div>
        <button class="comparison-expand-btn" onclick="var c=this.closest('.comparison-table-container');c.classList.toggle('is-expanded');this.setAttribute('aria-expanded',c.classList.contains('is-expanded'))" aria-expanded="false" aria-label="Show all features">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 7.5l5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </button>
        <div class="comparison-benchmark-cta">
          <a href="${APP_ROUTES.dashboard}" class="btn btn-primary btn-md comparison-benchmark-btn">
            <span class="btn-text-wrapper"><span class="btn-text">Open Live Dashboard&nbsp;›</span><span class="btn-text-clone">Open Live Dashboard&nbsp;›</span></span>
          </a>
        </div>
      </div>
    </div>

    <!-- CTA Strip -->
    <div class="cta-strip reveal" id="demo">
      <div class="cta-strip-text">
        <div class="cta-strip-sub">Ready to pool compute with Sharedots?</div>
        <div class="cta-strip-title">Spin up a Coordinator, join your nodes, and run your first job in 60 seconds.</div>
      </div>
      <div class="cta-strip-buttons">
        <a href="${APP_ROUTES.dashboard}" class="btn btn-primary btn-lg cta-strip-btn-accent">
          <span class="btn-text-wrapper"><span class="btn-text">Start building</span><span class="btn-text-clone">Start building</span></span>
        </a>
        <a href="${APP_ROUTES.dashboard}" class="btn btn-secondary btn-lg cta-strip-btn-outline">
          <span class="btn-text-wrapper"><span class="btn-text">Open Dashboard</span><span class="btn-text-clone">Open Dashboard</span></span>
        </a>
      </div>
    </div>
  </section>`;

export default function BentoGrid() {
  return (
    <div dangerouslySetInnerHTML={{ __html: bentoHtml }} />
  );
}
