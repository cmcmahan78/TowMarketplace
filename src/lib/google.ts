import { env } from "@/lib/env";
// Google sign-in (OAuth 2.0 authorization code flow with PKCE and a state check).
// Endpoints can be overridden by env vars only so tests can use a stand-in server.
export const GOOGLE = {
  authUrl: process.env.GOOGLE_AUTH_URL || "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token",
  userinfoUrl: process.env.GOOGLE_USERINFO_URL || "https://openidconnect.googleapis.com/v1/userinfo",
};
export const googleClientId = () => env("GOOGLE_CLIENT_ID");
export const googleClientSecret = () => env("GOOGLE_CLIENT_SECRET");
export const googleEnabled = () => !!(googleClientId() && googleClientSecret());
export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const redirectUri = () => `${appUrl()}/api/auth/google/callback`;
export const OAUTH_COOKIE = "ttm_google";

export const safeNext = (v: string | null | undefined) =>
  v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/account";
