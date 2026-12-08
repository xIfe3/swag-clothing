import { createPersistentStore } from "@/shared/lib/persistent-store";

export interface AccountService {
  requestCode(email: string): Promise<void>;
  signIn(email: string, code: string): Promise<string>;
  refreshSession(): Promise<void>;
  signOut(): Promise<void>;
  getSnapshot: () => ReturnType<typeof accountStore.getSnapshot>;
  getServerSnapshot: () => ReturnType<typeof accountStore.getServerSnapshot>;
  subscribe: (listener: () => void) => () => void;
}

export class AccountServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountServiceError";
  }
}

const STORAGE_KEY = "swag-account-email-v1";

const accountStore = createPersistentStore({
  key: STORAGE_KEY,
  initialValue: null as string | null,
  isValid: (value: unknown): value is string | null =>
    value === null || typeof value === "string",
  invalidMessage: "Saved account information is invalid.",
  storageErrorMessage: "Account information could not be read or saved.",
});

async function postAccountRequest(path: string, body: Record<string, string>) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "Account request could not be completed.";
    throw new AccountServiceError(message);
  }
  return result;
}

export const accountService: AccountService = {
  getSnapshot: accountStore.getSnapshot,
  getServerSnapshot: accountStore.getServerSnapshot,
  subscribe: accountStore.subscribe,
  async requestCode(email) {
    await postAccountRequest("/api/account/request-code", { email });
  },
  async signIn(email, code) {
    const result = await postAccountRequest("/api/account/verify-code", {
      email,
      code,
    });
    if (
      typeof result !== "object" ||
      result === null ||
      !("email" in result) ||
      typeof result.email !== "string"
    ) {
      throw new AccountServiceError("Account service returned an invalid response.");
    }
    accountStore.set(result.email);
    if (accountStore.getSnapshot().error) {
      throw new AccountServiceError("Account information could not be saved.");
    }
    return result.email;
  },
  async refreshSession() {
    const response = await fetch("/api/account/session", { cache: "no-store" });
    if (response.status === 401) {
      accountStore.set(null);
      return;
    }
    const result: unknown = await response.json().catch(() => null);
    if (
      !response.ok ||
      typeof result !== "object" ||
      result === null ||
      !("email" in result) ||
      typeof result.email !== "string"
    ) {
      throw new AccountServiceError("Account session could not be verified.");
    }
    accountStore.set(result.email);
  },
  async signOut() {
    await postAccountRequest("/api/account/logout", {});
    accountStore.set(null);
  },
};
