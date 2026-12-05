import { jwtVerify, SignJWT } from "jose";

export const PORTAL_SESSION_COOKIE = "gko_portal_session";
export type PortalRole = "portal" | "finance_uploader";
const issuer = "gko-portal";
const audience = "gko-portal-users";
const sessionLifetime = "8h";

function getSigningKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createPortalSession(email: string, role: PortalRole = "portal") {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(sessionLifetime)
    .sign(getSigningKey());
}

export async function verifyPortalSession(token: string) {
  const key = getSigningKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer,
      audience,
    });
    return payload.sub ? payload : null;
  } catch {
    return null;
  }
}

export function getPortalRole(session: Awaited<ReturnType<typeof verifyPortalSession>>) {
  return session?.role === "finance_uploader" ? "finance_uploader" : "portal";
}
