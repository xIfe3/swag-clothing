"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { nigeriaStates } from "@/shared/config/delivery";
import type { CustomerAddress } from "@/shared/types/customer-address";

type AddressForm = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  state: string;
  city: string;
  addressLine: string;
  postalCode: string;
  isDefault: boolean;
};

const emptyAddress = (): AddressForm => ({
  id: "",
  label: "",
  fullName: "",
  phone: "",
  state: "",
  city: "",
  addressLine: "",
  postalCode: "",
  isDefault: false,
});

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function CustomerAddressBook() {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [form, setForm] = useState<AddressForm>(emptyAddress);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAddresses() {
    const response = await fetch("/api/account/addresses", { cache: "no-store" });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readError(result, "Saved addresses could not be loaded."));
    if (
      typeof result !== "object" ||
      result === null ||
      !("addresses" in result) ||
      !Array.isArray(result.addresses)
    ) {
      throw new Error("Address service returned invalid information.");
    }
    return result.addresses as CustomerAddress[];
  }

  useEffect(() => {
    let active = true;
    loadAddresses()
      .then((items) => {
        if (active) setAddresses(items);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Saved addresses could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isLoading && error.includes("Sign in")) {
    return (
      <section>
        <h2 className="mb-4 font-display text-2xl font-bold uppercase">
          Saved delivery addresses
        </h2>
        <p className="text-sm text-ink/70">
          Sign in to manage your saved delivery addresses.
        </p>
        <Link
          href="/account/login"
          className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Sign in
        </Link>
      </section>
    );
  }

  function editAddress(address: CustomerAddress) {
    setForm({
      id: address.id,
      label: address.label,
      fullName: address.fullName,
      phone: address.phone,
      state: address.state,
      city: address.city,
      addressLine: address.addressLine,
      postalCode: address.postalCode,
      isDefault: address.isDefault,
    });
    setError("");
    setMessage("");
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);
    const { id, ...address } = form;
    try {
      const response = await fetch(
        id ? `/api/account/addresses/${encodeURIComponent(id)}` : "/api/account/addresses",
        {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(address),
        },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Address could not be saved."));
      setAddresses(await loadAddresses());
      setForm(emptyAddress());
      setMessage(id ? "Address updated." : "Address saved.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Address could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeAddress(address: CustomerAddress) {
    if (!window.confirm(`Delete the ${address.label} address?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/account/addresses/${encodeURIComponent(address.id)}`, {
        method: "DELETE",
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Address could not be deleted."));
      setAddresses(await loadAddresses());
      if (form.id === address.id) setForm(emptyAddress());
      setMessage("Address deleted.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Address could not be deleted.");
    }
  }

  async function makeDefault(address: CustomerAddress) {
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/account/addresses/${encodeURIComponent(address.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...address, isDefault: true }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Default address could not be updated."));
      setAddresses(await loadAddresses());
      setMessage("Default address updated.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Default address could not be updated.");
    }
  }

  return (
    <section>
      <h2 className="mb-4 font-display text-2xl font-bold uppercase">Saved delivery addresses</h2>
      {error && <p role="alert" className="mb-4 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-4 border-l-2 border-ink pl-3 text-sm">{message}</p>}
      {isLoading ? (
        <p role="status">Loading saved addresses...</p>
      ) : addresses.length === 0 ? (
        <p className="mb-5 text-sm text-ink/65">No saved delivery addresses yet.</p>
      ) : (
        <ul className="mb-8 grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id} className="border border-ink/20 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold">{address.label}</h4>
                  {address.isDefault && <p className="mt-1 text-xs text-ink/65">Default address</p>}
                </div>
                <button type="button" onClick={() => editAddress(address)} className="min-h-9 text-sm underline underline-offset-4">Edit</button>
              </div>
              <p className="mt-3 text-sm">{address.fullName} / {address.phone}</p>
              <p className="mt-1 text-sm leading-6">
                {address.addressLine}, {address.city}, {address.state} {address.postalCode}
              </p>
              <div className="mt-4 flex flex-wrap gap-4">
                {!address.isDefault && (
                  <button type="button" onClick={() => void makeDefault(address)} className="min-h-9 text-sm underline underline-offset-4">
                    Make default
                  </button>
                )}
                <button type="button" onClick={() => void removeAddress(address)} className="min-h-9 text-sm underline underline-offset-4">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={saveAddress} className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <h4 className="font-semibold sm:col-span-2">{form.id ? "Edit address" : "Add an address"}</h4>
        <label className="text-sm">
          Address label
          <input required maxLength={60} value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="text-sm">
          Recipient name
          <input required maxLength={120} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="text-sm">
          Phone number
          <input required type="tel" maxLength={32} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="text-sm">
          State
          <select required value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-paper px-3">
            <option value="">Select a state</option>
            {nigeriaStates.map((state) => <option key={state} value={state}>{state}</option>)}
          </select>
        </label>
        <label className="text-sm">
          City or town
          <input required maxLength={120} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="text-sm">
          Postal code
          <input maxLength={32} value={form.postalCode} onChange={(event) => setForm({ ...form, postalCode: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="text-sm sm:col-span-2">
          Street address
          <input required maxLength={300} value={form.addressLine} onChange={(event) => setForm({ ...form, addressLine: event.target.value })} className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3" />
        </label>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} className="size-4 accent-ink" />
          Make this my default delivery address
        </label>
        <div className="flex gap-4 sm:col-span-2">
          <button type="submit" disabled={isSaving} className="min-h-11 bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-50">
            {isSaving ? "Saving..." : form.id ? "Update address" : "Save address"}
          </button>
          {form.id && <button type="button" onClick={() => setForm(emptyAddress())} className="min-h-11 text-sm underline underline-offset-4">Cancel</button>}
        </div>
      </form>
    </section>
  );
}
