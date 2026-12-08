import { NextRequest, NextResponse } from "next/server";
import { accountCookieName } from "@/server/auth";
import { getSessionEmailFromToken } from "@/server/auth";
import { getDatabase } from "@/server/db";
import { isRecord, jsonError, readString } from "@/server/http";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const email = await getSessionEmailFromToken(token);
    if (!email) return jsonError("Sign in to view your account.", 401);
    const sql = getDatabase();
    const rows = await sql<{
      email: string;
      full_name: string | null;
      phone: string | null;
      created_at: Date;
    }[]>`
      SELECT email, full_name, phone, created_at
      FROM customers
      WHERE email = ${email}
      LIMIT 1
    `;
    if (!rows[0]) return jsonError("Account profile was not found.", 404);
    return NextResponse.json({
      profile: {
        email: rows[0].email,
        fullName: rows[0].full_name ?? "",
        phone: rows[0].phone ?? "",
        createdAt: rows[0].created_at.toISOString(),
      },
    });
  } catch (issue) {
    console.error("Customer profile lookup failed", issue);
    return jsonError("Account profile could not be loaded.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const email = await getSessionEmailFromToken(token);
    if (!email) return jsonError("Sign in to update your account.", 401);
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Request body must be valid JSON.", 400);
    }
    if (!isRecord(payload)) return jsonError("Profile details are invalid.", 400);
    const fullName = readString(payload.fullName, 120);
    const phone = readString(payload.phone, 32);
    if (!fullName || !phone || !/^[+()\d.\-\s]{7,32}$/.test(phone)) {
      return jsonError("Enter a name and a valid phone number.", 400);
    }

    const sql = getDatabase();
    const rows = await sql<{ email: string; created_at: Date }[]>`
      UPDATE customers
      SET full_name = ${fullName}, phone = ${phone}
      WHERE email = ${email}
      RETURNING email, created_at
    `;
    if (!rows[0]) return jsonError("Account profile was not found.", 404);
    return NextResponse.json({
      profile: {
        email: rows[0].email,
        fullName,
        phone,
        createdAt: rows[0].created_at.toISOString(),
      },
    });
  } catch (issue) {
    console.error("Customer profile update failed", issue);
    return jsonError("Account profile could not be saved.", 503);
  }
}
