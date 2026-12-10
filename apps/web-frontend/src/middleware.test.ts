import { describe, expect, it } from "vitest";
import { isJwtStructurallyValidAndUnexpired, resolveMiddlewareDecision } from "./middleware";
import { APP_ROUTES } from "./lib/routes";

function makeJwtWithExp(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ sub: "user-1", exp: expSeconds }));
  return `${header}.${payload}.signature`;
}

describe("Web Frontend Route Middleware", () => {
  it("redirects legacy auth routes directly to /dashboard", () => {
    for (const authPath of [
      APP_ROUTES.login,
      APP_ROUTES.signinAlias,
      APP_ROUTES.signup,
      APP_ROUTES.confirmAccount,
      APP_ROUTES.forgotPassword,
      APP_ROUTES.resetPassword,
      APP_ROUTES.verifyMfa,
    ]) {
      expect(
        resolveMiddlewareDecision({
          pathname: authPath,
          searchParams: new URLSearchParams(),
        }),
      ).toEqual({ action: "redirect", destination: APP_ROUTES.dashboard });
    }
  });

  it("redirects legacy account routes directly to /dashboard", () => {
    for (const accountPath of [APP_ROUTES.account, APP_ROUTES.accountAlias, APP_ROUTES.sessions]) {
      expect(
        resolveMiddlewareDecision({
          pathname: accountPath,
          searchParams: new URLSearchParams(),
        }),
      ).toEqual({ action: "redirect", destination: APP_ROUTES.dashboard });
    }
  });

  it("allows /dashboard, /, and /how-it-works directly without auth", () => {
    for (const openPath of [APP_ROUTES.home, APP_ROUTES.howItWorks, APP_ROUTES.dashboard]) {
      expect(
        resolveMiddlewareDecision({
          pathname: openPath,
          searchParams: new URLSearchParams(),
        }),
      ).toEqual({ action: "next" });
    }
  });

  it("validates JWT structural expiration cleanly", () => {
    const futureSec = Math.floor(Date.now() / 1000) + 3600;
    const pastSec = Math.floor(Date.now() / 1000) - 3600;
    expect(isJwtStructurallyValidAndUnexpired(makeJwtWithExp(futureSec))).toBe(true);
    expect(isJwtStructurallyValidAndUnexpired(makeJwtWithExp(pastSec))).toBe(false);
    expect(isJwtStructurallyValidAndUnexpired("invalid-token")).toBe(false);
  });
});
