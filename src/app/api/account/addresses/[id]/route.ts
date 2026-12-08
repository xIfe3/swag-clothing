import { NextRequest, NextResponse } from "next/server";
import { accountCookieName, getSessionEmailFromToken } from "@/server/auth";
import {
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@/server/customer-addresses";
import { parseCustomerAddress } from "@/server/customer-address-input";
import { jsonError } from "@/server/http";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const email = await getSessionEmailFromToken(
      request.cookies.get(accountCookieName)?.value,
    );
    if (!email) return jsonError("Sign in to update saved addresses.", 401);
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return jsonError("Address ID is invalid.", 400);
    }
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Address details are invalid.", 400);
    }
    const address = parseCustomerAddress(payload);
    if (!address) return jsonError("Review the address details and try again.", 400);
    const saved = await updateCustomerAddress(email, id, address);
    if (!saved) return jsonError("Saved address was not found.", 404);
    return NextResponse.json({ address: saved });
  } catch (issue) {
    console.error("Saved address could not be updated", issue);
    return jsonError("Address could not be saved.", 503);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const email = await getSessionEmailFromToken(
      request.cookies.get(accountCookieName)?.value,
    );
    if (!email) return jsonError("Sign in to delete saved addresses.", 401);
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return jsonError("Address ID is invalid.", 400);
    }
    const deleted = await deleteCustomerAddress(email, id);
    if (!deleted) return jsonError("Saved address was not found.", 404);
    return NextResponse.json({ deleted: deleted.id });
  } catch (issue) {
    console.error("Saved address could not be deleted", issue);
    return jsonError("Address could not be deleted.", 503);
  }
}
