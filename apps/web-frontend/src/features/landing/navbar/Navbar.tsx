"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";
import { GitHubStarsButton } from "@/components/GitHubStarsButton";
import { APP_ROUTES } from "@/lib/routes";

const NAV_ITEMS = [
  { href: "#hiwSection", label: "How It Works", isHash: true },
  { href: "#features", label: "Features", isHash: true },
  { href: "#platform", label: "Platform", isHash: true },
  { href: APP_ROUTES.howItWorks, label: "Remote Suite", isHash: false },
  { href: "#footer", label: "Contact", isHash: true },
] as const;

const ROUTE_NAV_LINKS = [
  { href: APP_ROUTES.howItWorks, label: "Remote-Dots & AI" },
  { href: APP_ROUTES.animatedExplainer, label: "Animated Explainer" },
] as const;

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isHome = pathname === APP_ROUTES.home;
  const resolveHref = (href: string, isHash: boolean) =>
    isHash ? (isHome ? href : `${APP_ROUTES.home}${href}`) : href;

  return (
    <header
      className={`site-nav transition-all duration-300${mobileOpen ? " is-mobile-open" : ""}${
        scrolled ? " backdrop-blur-xl bg-black/75 shadow-[0_8px_32px_rgba(0,0,0,0.45)]" : ""
      }`}
      data-nav-shell=""
    >
      <nav className="navbar" aria-label="Main">
        <div className="navbar-inner">
          <Link
            href={APP_ROUTES.home}
            className="navbar-logo group transition-transform duration-200 hover:scale-[1.02]"
            aria-label="Sharedots"
          >
            <span className="navbar-logo-wordmark">
              <span className="inline-flex items-center gap-2.5 leading-none">
                <span className="transition-transform duration-300 group-hover:rotate-6">
                  <CircuitLogoSvg size="30px" />
                </span>
                <span className="font-bold text-lg leading-none tracking-wider text-white">
                  Sharedots
                </span>
              </span>
            </span>
            <CircuitLogoSvg size="30px" className="navbar-logo-symbol" />
          </Link>

          <div
            className="navbar-links"
            onMouseLeave={() => setHoveredNav(null)}
          >
            {NAV_ITEMS.map((item) => {
              const target = resolveHref(item.href, item.isHash);
              const isActive = !item.isHash && pathname === item.href;
              const isHighlighted = hoveredNav === item.href || isActive;
              return (
                <Link
                  key={item.href}
                  href={target}
                  onMouseEnter={() => setHoveredNav(item.href)}
                  className={`navbar-link relative h-[calc(100%-14px)] px-4 inline-flex items-center justify-center rounded-[12px] transition-colors duration-200 ${
                    isActive
                      ? "text-[#C4B5FD]"
                      : "hover:text-white"
                  }`}
                >
                  <span
                    className={`pointer-events-none absolute inset-0 rounded-[12px] bg-white/[0.08] border border-white/10 transition-all duration-200 ${
                      isHighlighted ? "opacity-100 scale-100" : "opacity-0 scale-[0.97]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 leading-none">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="navbar-actions">
            <GitHubStarsButton variant="navbar" />
            <Link
              href={APP_ROUTES.dashboard}
              onClick={() => setPendingHref(APP_ROUTES.dashboard)}
              aria-busy={pendingHref === APP_ROUTES.dashboard}
              className="btn btn-primary btn-sm navbar-cta-signup transition-transform duration-200 hover:scale-[1.03]"
            >
              {pendingHref === APP_ROUTES.dashboard ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Opening...</span>
                </span>
              ) : (
                <span className="btn-text-wrapper">
                  <span className="btn-text">Open Dashboard</span>
                  <span className="btn-text-clone">Open Dashboard</span>
                </span>
              )}
            </Link>

            <button
              type="button"
              className={`navbar-menu-toggle${mobileOpen ? " is-open" : ""}`}
              id="navbarMenuToggle"
              aria-expanded={mobileOpen}
              aria-controls="mobileNav"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="navbar-menu-toggle-box" aria-hidden="true">
                <span className="navbar-menu-toggle-line" />
                <span className="navbar-menu-toggle-line" />
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile navigation */}
      <div
        className={`mobile-nav transition-opacity duration-300${mobileOpen ? " is-open opacity-100" : " opacity-0"}`}
        id="mobileNav"
        aria-hidden={!mobileOpen}
      >
        <div
          className="mobile-nav-backdrop"
          data-mobile-nav-close=""
          tabIndex={-1}
          onClick={() => setMobileOpen(false)}
        />
        <div
          className={`mobile-nav-sheet transition-transform duration-300 ease-out${
            mobileOpen ? " translate-y-0" : " -translate-y-3"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
        >
          <div className="mobile-nav-scroll">
            <nav className="mobile-nav-list" id="mobileNavList" aria-label="Mobile">
              {NAV_ITEMS.filter((i) => i.isHash).map((item) => (
                <Link
                  key={item.href}
                  href={resolveHref(item.href, item.isHash)}
                  className="mobile-nav-link transition-colors duration-150 hover:text-[#C4B5FD]"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              {ROUTE_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="mobile-nav-link transition-colors duration-150 hover:text-[#C4B5FD]"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <GitHubStarsButton variant="drawer" />
            </nav>
          </div>

          <div className="mobile-nav-footer">
            <Link
              href={APP_ROUTES.howItWorks}
              className="btn btn-secondary btn-sm"
              data-mobile-nav-close=""
              onClick={() => setMobileOpen(false)}
            >
              <span className="btn-text-wrapper">
                <span className="btn-text">Remote Suite</span>
                <span className="btn-text-clone">Remote Suite</span>
              </span>
            </Link>
            <Link
              href={APP_ROUTES.dashboard}
              className="btn btn-primary btn-sm"
              data-mobile-nav-close=""
              onClick={() => setMobileOpen(false)}
            >
              <span className="btn-text-wrapper">
                <span className="btn-text">Open Dashboard</span>
                <span className="btn-text-clone">Open Dashboard</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
