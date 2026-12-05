import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createPortalSession,
  PORTAL_SESSION_COOKIE,
} from "@/lib/portal-session";

export const runtime = "nodejs";

function matchesSecret(expected: string, actual: string) {
  const expectedDigest = createHash("sha256").update(expected).digest();
  const actualDigest = createHash("sha256").update(actual).digest();
  return timingSafeEqual(expectedDigest, actualDigest);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const configuredEmail = process.env.PORTAL_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.PORTAL_PASSWORD;
  const signingSecret = process.env.AUTH_SECRET;
  if (
    !configuredEmail ||
    !configuredPassword ||
    configuredPassword.length < 12 ||
    !signingSecret ||
    new TextEncoder().encode(signingSecret).length < 32
  ) {
    return NextResponse.json(
      { error: "PORTAL_EMAIL, PORTAL_PASSWORD, atau AUTH_SECRET belum dikonfigurasi dengan benar." },
      { status: 500 },
    );
  }

  let credentials: { email?: unknown; password?: unknown };
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ error: "Format login tidak valid." }, { status: 400 });
  }

  const email = typeof credentials.email === "string" ? credentials.email.trim().toLowerCase() : "";
  const password = typeof credentials.password === "string" ? credentials.password : "";
  const emailMatches = matchesSecret(configuredEmail, email);
  const passwordMatches = matchesSecret(configuredPassword, password);
  if (email.length > 254 || password.length > 1024 || !emailMatches || !passwordMatches) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak sesuai." },
      { status: 401 },
    );
  }

  const token = await createPortalSession(configuredEmail);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(PORTAL_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}
