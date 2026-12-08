import "server-only";
import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { createSessionForEmail, hashCode } from "@/server/auth";
import { getDatabase } from "@/server/db";
import { escapeEmailHtml } from "@/server/email-template";
import { sendEmail } from "@/server/resend";
import type { AdminRole } from "@/server/admin-auth";

const inviteLifetimeHours = 48;

export class AdminInviteError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AdminInviteError";
  }
}

function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function codeMatches(storedHash: string, email: string, code: string) {
  const expected = Buffer.from(storedHash, "hex");
  const received = Buffer.from(hashCode(email, code), "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function invitationUrl(token: string) {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configuredUrl) {
    throw new AdminInviteError("NEXT_PUBLIC_SITE_URL is not configured.", 503);
  }
  let base: URL;
  try {
    base = new URL(configuredUrl);
  } catch {
    throw new AdminInviteError("NEXT_PUBLIC_SITE_URL is invalid.", 503);
  }
  if (
    base.protocol !== "https:" &&
    !(base.protocol === "http:" && base.hostname === "localhost")
  ) {
    throw new AdminInviteError("Admin invitation links require HTTPS.", 503);
  }
  return new URL(`/admin/invite?token=${encodeURIComponent(token)}`, base).toString();
}

export async function createAdminInvitation(email: string, invitedBy: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const token = randomBytes(32).toString("base64url");
  const code = String(randomInt(100_000, 1_000_000));
  const tokenHash = hashInviteToken(token);
  const codeHash = hashCode(normalizedEmail, code);
  const link = invitationUrl(token);
  const sql = getDatabase();
  const rows = await sql<{ email: string; expires_at: Date }[]>`
    INSERT INTO admin_invites (
      email, token_hash, code_hash, invited_by, expires_at, attempts, created_at
    )
    SELECT
      ${normalizedEmail}, ${tokenHash}, ${codeHash}, ${invitedBy},
      NOW() + (${inviteLifetimeHours} * INTERVAL '1 hour'), 0, NOW()
    WHERE NOT EXISTS (
      SELECT 1 FROM admin_users
      WHERE email = ${normalizedEmail} AND status = 'active'
    )
    ON CONFLICT (email) DO UPDATE
    SET token_hash = EXCLUDED.token_hash,
        code_hash = EXCLUDED.code_hash,
        invited_by = EXCLUDED.invited_by,
        expires_at = EXCLUDED.expires_at,
        attempts = 0,
        created_at = NOW()
    WHERE admin_invites.created_at < NOW() - INTERVAL '60 seconds'
    RETURNING email, expires_at
  `;
  if (!rows[0]) {
    const activeAdmin = await sql<{ email: string }[]>`
      SELECT email FROM admin_users
      WHERE email = ${normalizedEmail} AND status = 'active'
      LIMIT 1
    `;
    if (activeAdmin[0]) {
      throw new AdminInviteError("That email already has admin access.", 409);
    }
    throw new AdminInviteError("Wait one minute before resending this invitation.", 429);
  }

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Invitation to manage the SWAG store",
      text: `You have been invited by ${invitedBy} to administer the SWAG store. Open this one-time invitation link: ${link}\n\nEnter this verification code to accept: ${code}\n\nThe invitation expires in ${inviteLifetimeHours} hours. If you did not expect this email, you can ignore it.`,
      html: `<p>You have been invited by ${escapeEmailHtml(invitedBy)} to administer the SWAG store.</p><p><a class="swag-email-cta" href="${escapeEmailHtml(link)}" style="display:inline-block; background:#963b32; color:#f2efe8; padding:14px 20px; font-family:Arial,sans-serif; font-size:14px; font-weight:700; text-decoration:none;">Open invitation</a></p><p>Enter this verification code to accept:</p><p><strong style="font-family:'Courier New',monospace; font-size:22px; letter-spacing:6px;">${code}</strong></p><p>The invitation expires in ${inviteLifetimeHours} hours. If you did not expect this email, you can ignore it.</p>`,
      idempotencyKey: `admin-invite-${normalizedEmail}-${tokenHash.slice(0, 24)}`,
    });
  } catch (issue) {
    await sql`
      DELETE FROM admin_invites
      WHERE email = ${normalizedEmail} AND token_hash = ${tokenHash}
    `;
    throw new AdminInviteError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "The invitation email could not be sent.",
      issue instanceof Error && issue.message.includes("not configured")
        ? 503
        : 502,
    );
  }

  return {
    email: rows[0].email,
    expiresAt: rows[0].expires_at.toISOString(),
  };
}

export async function listAdminAccess() {
  const sql = getDatabase();
  const [admins, invites] = await Promise.all([
    sql<{ email: string; role: AdminRole; status: string; created_at: Date }[]>`
      SELECT email, role, status, created_at
      FROM admin_users
      ORDER BY role DESC, email ASC
    `,
    sql<{ email: string; invited_by: string; expires_at: Date; created_at: Date }[]>`
      SELECT email, invited_by, expires_at, created_at
      FROM admin_invites
      WHERE expires_at > NOW()
      ORDER BY created_at DESC
    `,
  ]);
  return {
    admins: admins.map((admin) => ({
      email: admin.email,
      role: admin.role,
      status: admin.status,
      createdAt: admin.created_at.toISOString(),
    })),
    invitations: invites.map((invite) => ({
      email: invite.email,
      invitedBy: invite.invited_by,
      expiresAt: invite.expires_at.toISOString(),
      createdAt: invite.created_at.toISOString(),
    })),
  };
}

export async function acceptAdminInvitation(token: string, code: string) {
  const tokenHash = hashInviteToken(token);
  const sql = getDatabase();
  const result = await sql.begin(async (transaction) => {
    const rows = await transaction<{
      email: string;
      code_hash: string;
      invited_by: string;
      expires_at: Date;
      attempts: number;
    }[]>`
      SELECT email, code_hash, invited_by, expires_at, attempts
      FROM admin_invites
      WHERE token_hash = ${tokenHash}
      FOR UPDATE
    `;
    const invite = rows[0];
    if (!invite) return { error: "This invitation is invalid or expired.", status: 400 };
    if (invite.expires_at.getTime() <= Date.now() || invite.attempts >= 5) {
      await transaction`DELETE FROM admin_invites WHERE email = ${invite.email}`;
      return { error: "This invitation is invalid or expired.", status: 400 };
    }
    if (!codeMatches(invite.code_hash, invite.email, code)) {
      await transaction`
        UPDATE admin_invites SET attempts = attempts + 1
        WHERE email = ${invite.email}
      `;
      return { error: "This invitation is invalid or expired.", status: 400 };
    }

    const activated = await transaction<{ email: string }[]>`
      INSERT INTO admin_users (email, role, status, invited_by)
      VALUES (${invite.email}, 'admin', 'active', ${invite.invited_by})
      ON CONFLICT (email) DO UPDATE
      SET role = 'admin', status = 'active',
          invited_by = EXCLUDED.invited_by, updated_at = NOW()
      WHERE admin_users.role <> 'superadmin'
      RETURNING email
    `;
    if (!activated[0]) {
      await transaction`DELETE FROM admin_invites WHERE email = ${invite.email}`;
      return { error: "This invitation is invalid or expired.", status: 400 };
    }
    await transaction`DELETE FROM admin_invites WHERE email = ${invite.email}`;
    return { email: invite.email };
  });

  if (!("email" in result) || typeof result.email !== "string") {
    const message =
      "error" in result && typeof result.error === "string"
        ? result.error
        : "This invitation is invalid or expired.";
    const status =
      "status" in result && typeof result.status === "number"
        ? result.status
        : 400;
    throw new AdminInviteError(message, status);
  }
  return createSessionForEmail(result.email);
}

export async function disableAdminAccount(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const sql = getDatabase();
  const rows = await sql<{ email: string; role: AdminRole }[]>`
    UPDATE admin_users
    SET status = 'disabled', updated_at = NOW()
    WHERE email = ${normalizedEmail} AND role = 'admin' AND status = 'active'
    RETURNING email, role
  `;
  return rows[0] ?? null;
}

export async function cancelAdminInvitation(email: string) {
  const sql = getDatabase();
  const rows = await sql<{ email: string }[]>`
    DELETE FROM admin_invites
    WHERE email = ${email.trim().toLowerCase()}
    RETURNING email
  `;
  return rows[0] ?? null;
}
