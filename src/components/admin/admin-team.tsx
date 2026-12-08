"use client";

import { useEffect, useState, type FormEvent } from "react";

interface AdminAccessData {
  currentAdmin: { email: string; role: "superadmin" | "admin" };
  admins: {
    email: string;
    role: "superadmin" | "admin";
    status: "active" | "disabled";
    createdAt: string;
  }[];
  invitations: {
    email: string;
    invitedBy: string;
    expiresAt: string;
    createdAt: string;
  }[];
}

function readError(body: unknown, fallback: string) {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function AdminTeam() {
  const [data, setData] = useState<AdminAccessData | null>(null);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAdmins() {
    const response = await fetch("/api/admin/admins", { cache: "no-store" });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readError(result, "Admin access could not be loaded."));
    setData(result as AdminAccessData);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/admins", { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readError(result, "Admin access could not be loaded."));
        return result as AdminAccessData;
      })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Admin access could not be loaded.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function inviteAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Invitation could not be sent."));
      setEmail("");
      setMessage("Invitation sent with an acceptance link and verification code.");
      await loadAdmins();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Invitation could not be sent.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeAccess(targetEmail: string) {
    if (!window.confirm(`Remove admin access or cancel the invitation for ${targetEmail}?`)) {
      return;
    }
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/admins/${encodeURIComponent(targetEmail)}`, {
        method: "DELETE",
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(readError(result, "Admin access could not be removed."));
      setMessage("Admin access updated.");
      await loadAdmins();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Admin access could not be removed.");
    }
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-4xl font-black uppercase">Admin access</h1>
        <p className="mt-2 text-sm text-ink/70">
          Invite staff by email. Each invite requires its link and a one-time email code.
        </p>
      </header>
      {error && <p role="alert" className="mb-5 border-l-2 border-accent pl-3 text-sm">{error}</p>}
      {message && <p role="status" className="mb-5 border-l-2 border-ink pl-3 text-sm">{message}</p>}
      {isLoading ? (
        <p role="status">Loading admin access...</p>
      ) : !data ? (
        <p>Admin access could not be loaded.</p>
      ) : (
        <>
          <p className="mb-6 text-sm">
            Signed in as <span className="font-mono">{data.currentAdmin.email}</span> ({data.currentAdmin.role})
          </p>
          <form onSubmit={inviteAdmin} className="mb-10 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label className="flex-1 text-sm">
              New admin email
              <input
                type="email"
                required
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 min-h-11 w-full border border-ink/25 bg-transparent px-3"
              />
            </label>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 self-end bg-ink px-5 text-sm font-semibold text-paper disabled:opacity-50"
            >
              {isSaving ? "Sending..." : "Invite admin"}
            </button>
          </form>

          <section>
            <h2 className="mb-3 font-display text-2xl font-bold uppercase">Current admins</h2>
            {data.admins.length === 0 ? (
              <p className="border-y border-ink/20 py-5 text-sm text-ink/65">No admin accounts are registered yet.</p>
            ) : (
              <ul className="border-y border-ink/20">
                {data.admins.map((admin) => (
                  <li key={admin.email} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-4 last:border-b-0">
                    <div>
                      <p className="font-mono text-sm">{admin.email}</p>
                      <p className="mt-1 text-xs capitalize text-ink/65">{admin.role} / {admin.status}</p>
                    </div>
                    {data.currentAdmin.role === "superadmin" &&
                      admin.role !== "superadmin" &&
                      admin.status === "active" && (
                        <button
                          type="button"
                          onClick={() => void removeAccess(admin.email)}
                          className="min-h-10 text-sm underline underline-offset-4"
                        >
                          Remove access
                        </button>
                      )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-10">
            <h2 className="mb-3 font-display text-2xl font-bold uppercase">Pending invitations</h2>
            {data.invitations.length === 0 ? (
              <p className="border-y border-ink/20 py-5 text-sm text-ink/65">No pending invitations.</p>
            ) : (
              <ul className="border-y border-ink/20">
                {data.invitations.map((invite) => (
                  <li key={invite.email} className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-4 last:border-b-0">
                    <div>
                      <p className="font-mono text-sm">{invite.email}</p>
                      <p className="mt-1 text-xs text-ink/65">
                        Expires {new Date(invite.expiresAt).toLocaleString("en-NG")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeAccess(invite.email)}
                      className="min-h-10 text-sm underline underline-offset-4"
                    >
                      Cancel invite
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
