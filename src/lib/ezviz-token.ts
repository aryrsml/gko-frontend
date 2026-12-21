import "server-only";
import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const TOKEN_REFRESH_MARGIN_MS = 24 * 60 * 60 * 1000;
const LOCK_LEASE_SECONDS = 30;
const MAX_WAIT_MS = 20_000;
const POLL_INTERVAL_MS = 500;

type EzvizTokenState = {
  access_token: string | null;
  expires_at: string | null;
};

type EzvizTokenResponse = {
  code?: string | number;
  msg?: string;
  data?: {
    accessToken?: string;
    expireTime?: string | number;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseExpiry(value: unknown): Date {
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error("EZVIZ token response is missing expireTime.");
  }

  const numericValue = Number(value);
  const expiry = Number.isFinite(numericValue)
    ? new Date(numericValue < 100_000_000_000 ? numericValue * 1000 : numericValue)
    : new Date(String(value));

  if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= Date.now()) {
    throw new Error("EZVIZ token response has an invalid expireTime.");
  }
  return expiry;
}

async function readTokenState(): Promise<EzvizTokenState> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ezviz_token_state")
    .select("access_token, expires_at")
    .eq("id", "ezviz")
    .maybeSingle();

  if (error) throw new Error(`Failed to read EZVIZ token state: ${error.message}`);
  return data ?? { access_token: null, expires_at: null };
}

function hasUsableToken(state: EzvizTokenState, refreshMarginMs: number) {
  if (!state.access_token || !state.expires_at) return false;
  const expiresAt = new Date(state.expires_at).getTime();
  return Number.isFinite(expiresAt) && expiresAt > Date.now() + refreshMarginMs;
}

async function requestNewToken(): Promise<{ accessToken: string; expiresAt: Date }> {
  const authUrl = process.env.EZVIZ_AUTH_URL?.trim();
  const appKey = process.env.EZVIZ_APP_KEY?.trim();
  const appSecret = process.env.EZVIZ_APP_SECRET?.trim();
  if (!authUrl || !appKey || !appSecret) {
    throw new Error("EZVIZ_AUTH_URL, EZVIZ_APP_KEY, and EZVIZ_APP_SECRET must be configured.");
  }
  if (!authUrl.startsWith("https://")) {
    throw new Error("EZVIZ_AUTH_URL must use HTTPS.");
  }

  const response = await fetch(authUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ appKey, appSecret }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`EZVIZ token request failed with HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || String(payload.code ?? "") !== "200" || !isRecord(payload.data)) {
    throw new Error("EZVIZ rejected the token request or returned an invalid response.");
  }

  const tokenData = payload.data as NonNullable<EzvizTokenResponse["data"]>;
  const accessToken = tokenData?.accessToken;
  if (typeof accessToken !== "string" || accessToken.trim().length === 0) {
    throw new Error("EZVIZ token response is missing accessToken.");
  }
  return { accessToken, expiresAt: parseExpiry(tokenData.expireTime) };
}

async function claimRefreshLock(lockOwner: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("claim_ezviz_token_refresh", {
    p_lock_owner: lockOwner,
    p_lease_seconds: LOCK_LEASE_SECONDS,
  });
  if (error) throw new Error(`Failed to claim EZVIZ refresh lock: ${error.message}`);
  if (typeof data !== "boolean") {
    throw new Error("Supabase returned an invalid EZVIZ refresh lock result.");
  }
  return data;
}

async function saveNewToken(lockOwner: string, accessToken: string, expiresAt: Date) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ezviz_token_state")
    .update({
      access_token: accessToken,
      expires_at: expiresAt.toISOString(),
      lock_owner: null,
      lock_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "ezviz")
    .eq("lock_owner", lockOwner)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(`Failed to save EZVIZ token: ${error.message}`);
  if (!data) throw new Error("EZVIZ refresh lock expired before the token could be saved.");
}

async function releaseRefreshLock(lockOwner: string) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("ezviz_token_state")
    .update({ lock_owner: null, lock_expires_at: null })
    .eq("id", "ezviz")
    .eq("lock_owner", lockOwner);
  if (error) throw new Error(`Failed to release EZVIZ refresh lock: ${error.message}`);
}

async function wait(milliseconds: number) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function getEzvizAccessToken() {
  const supabase = createAdminClient();
  const { error: seedError } = await supabase
    .from("ezviz_token_state")
    .upsert({ id: "ezviz" }, { onConflict: "id", ignoreDuplicates: true });
  if (seedError) throw new Error(`Failed to initialize EZVIZ token state: ${seedError.message}`);

  const deadline = Date.now() + MAX_WAIT_MS;
  while (Date.now() < deadline) {
    const state = await readTokenState();
    if (hasUsableToken(state, TOKEN_REFRESH_MARGIN_MS)) {
      return { accessToken: state.access_token!, expiresAt: state.expires_at! };
    }

    const lockOwner = randomUUID();
    if (await claimRefreshLock(lockOwner)) {
      try {
        const token = await requestNewToken();
        await saveNewToken(lockOwner, token.accessToken, token.expiresAt);
        return { accessToken: token.accessToken, expiresAt: token.expiresAt.toISOString() };
      } finally {
        await releaseRefreshLock(lockOwner);
      }
    }

    const refreshedState = await readTokenState();
    if (hasUsableToken(refreshedState, 60_000)) {
      return { accessToken: refreshedState.access_token!, expiresAt: refreshedState.expires_at! };
    }
    await wait(POLL_INTERVAL_MS);
  }

  throw new Error("Timed out waiting for another EZVIZ token refresh.");
}
