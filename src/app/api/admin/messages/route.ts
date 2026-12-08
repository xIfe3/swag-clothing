import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/server/admin-auth";
import { getDatabase } from "@/server/db";
import { escapeEmailHtml } from "@/server/email-template";
import { isRecord, jsonError } from "@/server/http";
import {
  createNewsletterUnsubscribeSignature,
} from "@/server/newsletter-unsubscribe";
import { sendMarketingEmailBatch } from "@/server/resend";

const maximumBatchSize = 100;

function getSiteOrigin() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configuredUrl) throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
  const url = new URL(configuredUrl);
  if (
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && url.hostname === "localhost")) ||
    url.username ||
    url.password
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be a secure site URL.");
  }
  return url.origin;
}

function campaignHtml(body: string, unsubscribeUrl: string) {
  const paragraphs = body
    .trim()
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p>${escapeEmailHtml(paragraph).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
  return `${paragraphs}<p><a href="${escapeEmailHtml(unsubscribeUrl)}">Unsubscribe from marketing emails</a></p>`;
}

export async function GET(request: NextRequest) {
  if (!(await getAdminEmailFromRequest(request))) {
    return jsonError("Admin access is required.", 401);
  }
  try {
    const sql = getDatabase();
    const rows = await sql<{ count: number }[]>`
      SELECT COUNT(*)::INTEGER AS count
      FROM newsletter_subscribers
      WHERE status = 'active'
    `;
    return NextResponse.json({ activeSubscribers: rows[0]?.count ?? 0 });
  } catch (issue) {
    console.error("Marketing email audience could not be loaded", issue);
    return jsonError("Subscriber count could not be loaded.", 503);
  }
}

export async function POST(request: NextRequest) {
  if (!(await getAdminEmailFromRequest(request))) {
    return jsonError("Admin access is required.", 401);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Email details are invalid.", 400);
  }
  if (!isRecord(payload)) return jsonError("Email details are invalid.", 400);
  const subject =
    typeof payload.subject === "string" ? payload.subject.trim() : "";
  const body = typeof payload.body === "string" ? payload.body.trim() : "";
  if (!subject || subject.length > 120 || !body || body.length > 5000) {
    return jsonError(
      "Enter a subject up to 120 characters and a message up to 5,000 characters.",
      400,
    );
  }

  let sql: ReturnType<typeof getDatabase>;
  try {
    sql = getDatabase();
  } catch (issue) {
    console.error("Marketing email audience could not be loaded", issue);
    return jsonError("Customer emails could not be prepared.", 503);
  }

  let accepted = 0;
  let eligible = 0;
  try {
    const subscribers = await sql<{ email: string }[]>`
      SELECT email
      FROM newsletter_subscribers
      WHERE status = 'active'
      ORDER BY created_at ASC
    `;
    if (subscribers.length === 0) {
      return jsonError("There are no active newsletter subscribers.", 409);
    }

    eligible = subscribers.length;
    const siteOrigin = getSiteOrigin();
    for (let offset = 0; offset < subscribers.length; offset += maximumBatchSize) {
      const batch = subscribers.slice(offset, offset + maximumBatchSize);
      const messages = batch.map(({ email }) => {
        const signature = createNewsletterUnsubscribeSignature(email);
        const unsubscribePageUrl = new URL(
          "/newsletter/unsubscribe",
          siteOrigin,
        );
        unsubscribePageUrl.searchParams.set("email", email);
        unsubscribePageUrl.searchParams.set("signature", signature);
        const unsubscribePostUrl = new URL(
          "/api/newsletter/unsubscribe",
          siteOrigin,
        );
        unsubscribePostUrl.searchParams.set("email", email);
        unsubscribePostUrl.searchParams.set("signature", signature);
        return {
          to: email,
          subject,
          text: `${body}\n\nUnsubscribe from marketing emails: ${unsubscribePageUrl.toString()}`,
          html: campaignHtml(body, unsubscribePageUrl.toString()),
          unsubscribeUrl: unsubscribePostUrl.toString(),
        };
      });
      await sendMarketingEmailBatch(messages);
      accepted += batch.length;
    }

    return NextResponse.json(
      { sent: accepted, eligible: subscribers.length },
      { status: 202 },
    );
  } catch (issue) {
    console.error("Marketing email campaign could not be sent", {
      accepted,
      eligible,
      issue,
    });
    const error =
      accepted > 0
        ? `Email delivery stopped after ${accepted} messages were accepted. Check the email provider before sending again.`
        : "Email delivery could not be completed. Check the email provider configuration.";
    return NextResponse.json(
      { error, sent: accepted, eligible },
      { status: 502 },
    );
  }
}
