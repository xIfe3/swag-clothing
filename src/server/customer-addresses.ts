import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/server/db";
import type {
  CustomerAddress,
  CustomerAddressInput,
} from "@/shared/types/customer-address";

interface AddressRow {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  state: string;
  city: string;
  address_line: string;
  postal_code: string;
  is_default: boolean;
  created_at: Date;
}

function mapAddress(row: AddressRow): CustomerAddress {
  return {
    id: row.id,
    label: row.label,
    fullName: row.full_name,
    phone: row.phone,
    state: row.state,
    city: row.city,
    addressLine: row.address_line,
    postalCode: row.postal_code,
    isDefault: row.is_default,
    createdAt: row.created_at.toISOString(),
  };
}

export async function listCustomerAddresses(email: string) {
  const sql = getDatabase();
  const rows = await sql<AddressRow[]>`
    SELECT id, label, full_name, phone, state, city, address_line,
           postal_code, is_default, created_at
    FROM customer_addresses
    WHERE email = ${email}
    ORDER BY is_default DESC, created_at DESC
  `;
  return rows.map(mapAddress);
}

export async function createCustomerAddress(
  email: string,
  input: CustomerAddressInput,
) {
  const sql = getDatabase();
  const id = randomUUID();
  return sql.begin(async (transaction) => {
    await transaction`
      SELECT email FROM customers WHERE email = ${email} FOR UPDATE
    `;
    const countRows = await transaction<{ count: string }[]>`
      SELECT COUNT(*)::TEXT AS count FROM customer_addresses WHERE email = ${email}
    `;
    if (Number(countRows[0]?.count ?? 0) >= 10) {
      throw new Error("You can save up to ten delivery addresses.");
    }
    const isDefault = input.isDefault || Number(countRows[0]?.count ?? 0) === 0;
    if (isDefault) {
      await transaction`
        UPDATE customer_addresses SET is_default = FALSE
        WHERE email = ${email}
      `;
    }
    const rows = await transaction<AddressRow[]>`
      INSERT INTO customer_addresses (
        id, email, label, full_name, phone, state, city, address_line,
        postal_code, is_default
      )
      VALUES (
        ${id}, ${email}, ${input.label}, ${input.fullName}, ${input.phone},
        ${input.state}, ${input.city}, ${input.addressLine}, ${input.postalCode},
        ${isDefault}
      )
      RETURNING id, label, full_name, phone, state, city, address_line,
                postal_code, is_default, created_at
    `;
    return rows[0] ? mapAddress(rows[0]) : null;
  });
}

export async function updateCustomerAddress(
  email: string,
  id: string,
  input: CustomerAddressInput,
) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    const existing = await transaction<{ id: string }[]>`
      SELECT id FROM customer_addresses
      WHERE email = ${email} AND id = ${id}
      FOR UPDATE
    `;
    if (!existing[0]) return null;
    if (input.isDefault) {
      await transaction`
        UPDATE customer_addresses SET is_default = FALSE
        WHERE email = ${email}
      `;
    }
    const rows = await transaction<AddressRow[]>`
      UPDATE customer_addresses
      SET label = ${input.label},
          full_name = ${input.fullName},
          phone = ${input.phone},
          state = ${input.state},
          city = ${input.city},
          address_line = ${input.addressLine},
          postal_code = ${input.postalCode},
          is_default = ${input.isDefault},
          updated_at = NOW()
      WHERE email = ${email} AND id = ${id}
      RETURNING id, label, full_name, phone, state, city, address_line,
                postal_code, is_default, created_at
    `;
    return rows[0] ? mapAddress(rows[0]) : null;
  });
}

export async function deleteCustomerAddress(email: string, id: string) {
  const sql = getDatabase();
  return sql.begin(async (transaction) => {
    const rows = await transaction<{ id: string; is_default: boolean }[]>`
      DELETE FROM customer_addresses
      WHERE email = ${email} AND id = ${id}
      RETURNING id, is_default
    `;
    const deleted = rows[0];
    if (!deleted) return null;
    if (deleted.is_default) {
      await transaction`
        UPDATE customer_addresses
        SET is_default = TRUE, updated_at = NOW()
        WHERE id = (
          SELECT id FROM customer_addresses
          WHERE email = ${email}
          ORDER BY created_at DESC
          LIMIT 1
        )
      `;
    }
    return deleted;
  });
}
