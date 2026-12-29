import { NextResponse } from "next/server";
import { db } from "./db";
import { getAdminSession, getCustomerSession } from "./security";
import type { AdminRole, SessionPayload } from "./types";

export async function requireAdmin(
  allowedRoles?: AdminRole[]
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 }) };
  }
  const account = await db.findAdminById(session.sub);
  if (!account || !account.is_active) {
    return { error: NextResponse.json({ error: "Account removed or deactivated. Please log in again." }, { status: 401 }) };
  }
  if (allowedRoles && !allowedRoles.includes(account.role)) {
    return { error: NextResponse.json({ error: "Forbidden. Insufficient permissions." }, { status: 403 }) };
  }
  return { session: { ...session, adminRole: account.role, username: account.username, name: account.full_name } };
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
