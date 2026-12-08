import { NextRequest, NextResponse } from "next/server";
import { accountCookieName, getSessionEmailFromToken } from "@/server/auth";
import {
  createCustomerAddress,
  listCustomerAddresses,
} from "@/server/customer-addresses";
import { parseCustomerAddress } from "@/server/customer-address-input";
import { isRecord, jsonError } from "@/server/http";

export async function GET(request: NextRequest) {
  try {
    const email = await getSessionEmailFromToken(
      request.cookies.get(accountCookieName)?.value,
    );
    if (!email) return jsonError("Sign in to view saved addresses.", 401);
    return NextResponse.json({ addresses: await listCustomerAddresses(email) });
  } catch (issue) {
    console.error("Saved addresses could not be loaded", issue);
    return jsonError("Saved addresses could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const email = await getSessionEmailFromToken(
      request.cookies.get(accountCookieName)?.value,
    );
    if (!email) return jsonError("Sign in to save a delivery address.", 401);
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Address details are invalid.", 400);
    }
    if (!isRecord(payload)) return jsonError("Address details are invalid.", 400);
    const address = parseCustomerAddress(payload.address);
    if (!address) return jsonError("Review the address details and try again.", 400);
    const saved = await createCustomerAddress(email, address);
    if (!saved) return jsonError("Address could not be saved.", 503);
    return NextResponse.json({ address: saved }, { status: 201 });
  } catch (issue) {
    if (issue instanceof Error && issue.message.includes("up to ten")) {
      return jsonError(issue.message, 409);
    }
    console.error("Saved address could not be created", issue);
    return jsonError("Address could not be saved.", 503);
  }
}
