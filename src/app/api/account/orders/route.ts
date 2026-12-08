import { NextRequest, NextResponse } from "next/server";
import {
  accountCookieName,
  getSessionEmailFromToken,
} from "@/server/auth";
import { listOrdersForEmail } from "@/server/order-repository";
import { jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  try {
    const email = await getSessionEmailFromToken(token);
    if (!email) return jsonError("Sign in to view your order history.", 401);
    const orders = await listOrdersForEmail(email);
    return NextResponse.json({ orders });
  } catch (issue) {
    console.error("Account order history failed", issue);
    return jsonError("Order history is temporarily unavailable.", 503);
  }
}
