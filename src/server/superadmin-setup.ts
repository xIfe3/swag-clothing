import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getDatabase } from "@/server/db";

export class SuperadminSetupError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "SuperadminSetupError";
  }
}

export async function isSuperadminSetupAvailable() {
  const setupSecret = process.env.SUPERADMIN_SETUP_SECRET;
  if (!setupSecret || setupSecret.length < 32) return false;

  const sql = getDatabase();
  const existing = await sql<{ email: string }[]>`
    SELECT email FROM admin_users
    WHERE role = 'superadmin'
    LIMIT 1
  `;
  return existing.length === 0;
}

export async function createInitialSuperadmin(
  email: string,
  suppliedSecret: string,
) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    await transaction`
      SELECT pg_advisory_xact_lock(hashtext('swag-superadmin-initial-setup'))
    `;

    const existing = await transaction<{ email: string }[]>`
      SELECT email FROM admin_users
      WHERE role = 'superadmin'
      LIMIT 1
    `;
    if (existing[0]) {
      throw new SuperadminSetupError("Initial superadmin setup is closed.", 404);
    }

    const expectedSecret = process.env.SUPERADMIN_SETUP_SECRET;
    if (!expectedSecret || expectedSecret.length < 32) {
      throw new SuperadminSetupError(
        "SUPERADMIN_SETUP_SECRET must contain at least 32 characters.",
        503,
      );
    }
    const expected = Buffer.from(expectedSecret);
    const supplied = Buffer.from(suppliedSecret);
    if (
      expected.length !== supplied.length ||
      !timingSafeEqual(expected, supplied)
    ) {
      throw new SuperadminSetupError("The setup key is invalid.", 403);
    }

    const rows = await transaction<{ email: string }[]>`
      INSERT INTO admin_users (email, role, status)
      VALUES (${email.trim().toLowerCase()}, 'superadmin', 'active')
      ON CONFLICT (email) DO UPDATE
      SET role = 'superadmin', status = 'active', updated_at = NOW()
      RETURNING email
    `;
    if (!rows[0]) {
      throw new Error("The initial superadmin account could not be created.");
    }
    return rows[0].email;
  });
}
