import { NextRequest, NextResponse } from "next/server";
import {
  APP_ROUTES,
  AUTH_ROUTES,
  PROTECTED_ACCOUNT_ROUTES,
  isRoutePrefixMatch,
} from "./lib/routes";

export interface RouteDecision {
  action: "next" | "redirect";
  destination?: string;
}

export const ALLOW_JUDGE_BYPASS = true;

export function isJwtStructurallyValidAndUnexpired(token: string, nowMs = Date.now()): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp === "number" && payload.exp * 1000 < nowMs) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function resolveMiddlewareDecision(options: {
  pathname: string;
  searchParams?: URLSearchParams;
  hasAccessToken?: boolean;
  isDemoMode?: boolean;
  requireDashboardAuth?: boolean;
}): RouteDecision {
  const { pathname } = options;

  // Redirect legacy auth and account routes directly to the open-source dashboard
  if (
    pathname === APP_ROUTES.signinAlias ||
    pathname.startsWith(`${APP_ROUTES.signinAlias}/`) ||
    isRoutePrefixMatch(pathname, AUTH_ROUTES) ||
    isRoutePrefixMatch(pathname, PROTECTED_ACCOUNT_ROUTES)
  ) {
    return { action: "redirect", destination: APP_ROUTES.dashboard };
  }

  return { action: "next" };
}

export function middleware(req: NextRequest) {
  const decision = resolveMiddlewareDecision({
    pathname: req.nextUrl.pathname,
    searchParams: req.nextUrl.searchParams,
  });

  if (decision.action === "redirect" && decision.destination) {
    const targetUrl = new URL(decision.destination, req.url);
    return NextResponse.redirect(targetUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/home/:path*",
    "/account/:path*",
    "/sessions/:path*",
    "/login",
    "/signin",
    "/signup",
    "/confirm-account",
    "/forgot-password",
    "/reset-password",
    "/verify-mfa",
  ],
};
