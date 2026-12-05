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
  const uploaderEmail = process.env.FINANCE_UPLOAD_EMAIL?.trim().toLowerCase();
  const uploaderPassword = process.env.FINANCE_UPLOAD_PASSWORD;
  const signingSecret = process.env.AUTH_SECRET;
  if (
    !configuredEmail ||
    !configuredPassword ||
    configuredPassword.length < 12 ||
    Boolean(uploaderEmail) !== Boolean(uploaderPassword) ||
    (uploaderEmail !== undefined && uploaderEmail.length === 0) ||
    (uploaderPassword !== undefined && uploaderPassword.length < 12) ||
    !signingSecret ||
    new TextEncoder().encode(signingSecret).length < 32
  ) {
    return NextResponse.json(
      { error: "Konfigurasi akun portal, akun upload, atau AUTH_SECRET belum benar." },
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
  const uploaderEmailMatches = uploaderEmail ? matchesSecret(uploaderEmail, email) : false;
  const uploaderPasswordMatches = uploaderPassword ? matchesSecret(uploaderPassword, password) : false;
  const uploaderMatches = uploaderEmailMatches && uploaderPasswordMatches;
  if (
    email.length > 254 ||
    password.length > 1024 ||
    (!uploaderMatches && (!emailMatches || !passwordMatches))
  ) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak sesuai." },
      { status: 401 },
    );
  }

  const role = uploaderMatches ? "finance_uploader" : "portal";
  const token = await createPortalSession(uploaderMatches ? (uploaderEmail ?? configuredEmail) : configuredEmail, role);
  const response = NextResponse.json({ ok: true, role });
  response.cookies.set(PORTAL_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}
