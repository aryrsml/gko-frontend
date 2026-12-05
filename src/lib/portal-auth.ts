import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  PORTAL_SESSION_COOKIE,
  getPortalRole,
  verifyPortalSession,
  type PortalRole,
} from "@/lib/portal-session";

export async function getPortalSession() {
  const token = (await cookies()).get(PORTAL_SESSION_COOKIE)?.value;
  return token ? verifyPortalSession(token) : null;
}

export async function requirePortalRole(role: PortalRole) {
  const session = await getPortalSession();
  if (!session) redirect("/login");
  if (getPortalRole(session) !== role) {
    redirect(role === "portal" ? "/upload-laporan" : "/laporan");
  }
  return session;
}

export async function requirePortalSession() {
  return requirePortalRole("portal");
}
