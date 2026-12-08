import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { getSessionEmail, getSessionEmailFromToken } from "@/server/auth";
import { getDatabase } from "@/server/db";

export type AdminRole = "superadmin" | "admin";

export interface AdminIdentity {
  email: string;
  role: AdminRole;
}

export function hasAdminBearerToken(
  request: NextRequest,
  environmentKey: string,
) {
  const expected = process.env[environmentKey];
  const supplied = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");
  if (!expected || expected.length < 32 || !supplied) return false;
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return (
    expectedBytes.length === suppliedBytes.length &&
    timingSafeEqual(expectedBytes, suppliedBytes)
  );
}

async function getAdminIdentity(email: string): Promise<AdminIdentity | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const sql = getDatabase();

  if (allowedEmails.includes(normalizedEmail)) {
    await sql`
      INSERT INTO admin_users (email, role, status)
      VALUES (${normalizedEmail}, 'admin', 'active')
      ON CONFLICT (email) DO NOTHING
    `;
  }

  const rows = await sql<{ role: AdminRole }[]>`
    SELECT role FROM admin_users
    WHERE email = ${normalizedEmail} AND status = 'active'
    LIMIT 1
  `;
  return rows[0] ? { email: normalizedEmail, role: rows[0].role } : null;
}

export async function getAdminContextFromToken(token: string | undefined) {
  const email = await getSessionEmailFromToken(token);
  return email ? getAdminIdentity(email) : null;
}

export async function getAdminContextFromRequest(request: NextRequest) {
  const email = await getSessionEmail(request);
  return email ? getAdminIdentity(email) : null;
}

export async function getAdminEmailFromToken(token: string | undefined) {
  return (await getAdminContextFromToken(token))?.email ?? null;
}

export async function getAdminEmailFromRequest(request: NextRequest) {
  return (await getAdminContextFromRequest(request))?.email ?? null;
}

