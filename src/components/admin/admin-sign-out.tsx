"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { accountService } from "@/features/account/services/account-service";

export function AdminSignOut() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    try {
      await accountService.signOut();
      router.push("/admin/login");
      router.refresh();
    } catch {
      setError("Sign out could not be completed.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        className="min-h-10 text-left text-sm underline underline-offset-4"
      >
        Sign out
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-accent">{error}</p>}
    </div>
  );
}
