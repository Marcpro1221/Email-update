export type EmailAccount = {
  id: string;
  name: string;
  email: string;
  provider: "gmail";
  gmailClientId: string;
  gmailClientSecret: string;
  gmailRefreshToken: string;
  query?: string;
};

export type PublicEmailAccount = Pick<
  EmailAccount,
  "id" | "name" | "email" | "provider" | "query"
>;

export function getEmailAccounts(): EmailAccount[] {
  const raw = process.env.EMAIL_ACCOUNTS_JSON;

  if (!raw) {
    return [];
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("EMAIL_ACCOUNTS_JSON is not valid JSON.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("EMAIL_ACCOUNTS_JSON must be a JSON array.");
  }

  return parsed.map((item, index) => normalizeAccount(item, index));
}

export function toPublicAccount(account: EmailAccount): PublicEmailAccount {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    provider: account.provider,
    query: account.query
  };
}

function normalizeAccount(item: unknown, index: number): EmailAccount {
  if (!item || typeof item !== "object") {
    throw new Error(`Email account at index ${index} must be an object.`);
  }

  const account = item as Record<string, unknown>;
  const provider = account.provider === "gmail" ? "gmail" : null;

  if (!provider) {
    throw new Error(`Email account at index ${index} has an unsupported provider.`);
  }

  return {
    id: requiredString(account.id, "id", index),
    name: requiredString(account.name, "name", index),
    email: requiredString(account.email, "email", index),
    provider,
    gmailClientId: requiredString(account.gmailClientId, "gmailClientId", index),
    gmailClientSecret: requiredString(
      account.gmailClientSecret,
      "gmailClientSecret",
      index
    ),
    gmailRefreshToken: requiredString(
      account.gmailRefreshToken,
      "gmailRefreshToken",
      index
    ),
    query: optionalString(account.query)
  };
}

function requiredString(value: unknown, field: string, index: number): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Email account at index ${index} is missing ${field}.`);
  }

  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) {
    return undefined;
  }

  return value.trim();
}
