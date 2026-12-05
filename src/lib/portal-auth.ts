import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  PORTAL_SESSION_COOKIE,
  verifyPortalSession,
} from "@/lib/portal-session";

export async function requirePortalSession() {
  const token = (await cookies()).get(PORTAL_SESSION_COOKIE)?.value;
  const session = token ? await verifyPortalSession(token) : null;
  if (!session) redirect("/login");
  return session;
}
