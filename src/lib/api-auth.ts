import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "./security";
import type { AdminRole, SessionPayload } from "./types";

export async function requireAdmin(
  allowedRoles?: AdminRole[]
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 }) };
  }
  if (allowedRoles && session.adminRole && !allowedRoles.includes(session.adminRole)) {
    return { error: NextResponse.json({ error: "Forbidden. Insufficient permissions." }, { status: 403 }) };
  }
  return { session };
}

export async function requireCustomer(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCustomerSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Please sign in to continue." }, { status: 401 }) };
  }
  return { session };
}
