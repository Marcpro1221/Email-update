import type { EmailAccount } from "./emailAccounts";

type GmailHeader = {
  name: string;
  value: string;
};

type GmailBody = {
  data?: string;
};

type GmailPart = {
  mimeType?: string;
  body?: GmailBody;
  parts?: GmailPart[];
};

type GmailMessage = {
  id: string;
  threadId: string;
  internalDate?: string;
  snippet?: string;
  payload?: GmailPart & {
    headers?: GmailHeader[];
  };
};

export type LatestEmail = {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  accountEmail: string;
  accountName: string;
  provider: "gmail";
};

export async function fetchLatestGmailMessage(
  account: EmailAccount
): Promise<LatestEmail | null> {
  const accessToken = await getGmailAccessToken(account);
  const query = encodeURIComponent(account.query || "newer_than:30d");
  const listUrl =
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=1&q=${query}`;

  const listResponse = await fetch(listUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    cache: "no-store"
  });

  if (!listResponse.ok) {
    throw new Error(`Gmail message search failed: ${await listResponse.text()}`);
  }

  const listData = (await listResponse.json()) as {
    messages?: Array<{ id: string; threadId: string }>;
  };

  const latest = listData.messages?.[0];

  if (!latest) {
    return null;
  }

  const messageResponse = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${latest.id}?format=full`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      },
      cache: "no-store"
    }
  );

  if (!messageResponse.ok) {
    throw new Error(`Gmail message fetch failed: ${await messageResponse.text()}`);
  }

  const message = (await messageResponse.json()) as GmailMessage;
  const headers = message.payload?.headers || [];
  const dateHeader = getHeader(headers, "date");
  const internalDate = message.internalDate
    ? new Date(Number(message.internalDate)).toISOString()
    : new Date().toISOString();

  return {
    id: message.id,
    threadId: message.threadId,
    subject: getHeader(headers, "subject") || "(No subject)",
    from: getHeader(headers, "from") || "Unknown sender",
    to: getHeader(headers, "to") || account.email,
    date: dateHeader ? new Date(dateHeader).toISOString() : internalDate,
    snippet: message.snippet || "",
    body: extractMessageText(message.payload) || message.snippet || "",
    accountEmail: account.email,
    accountName: account.name,
    provider: "gmail"
  };
}

async function getGmailAccessToken(account: EmailAccount): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      client_id: account.gmailClientId,
      client_secret: account.gmailClientSecret,
      refresh_token: account.gmailRefreshToken,
      grant_type: "refresh_token"
    }),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Gmail token refresh failed: ${await response.text()}`);
  }

  const tokenData = (await response.json()) as { access_token?: string };

  if (!tokenData.access_token) {
    throw new Error("Gmail token refresh did not return an access token.");
  }

  return tokenData.access_token;
}

function getHeader(headers: GmailHeader[], name: string): string {
  const header = headers.find(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  );

  return header?.value || "";
}

function extractMessageText(part: GmailPart | undefined): string {
  if (!part) {
    return "";
  }

  if (part.mimeType === "text/plain" && part.body?.data) {
    return decodeBase64Url(part.body.data).trim();
  }

  const plainChild = part.parts
    ?.map((child) => extractMessageText(child))
    .find((text) => text.length > 0);

  if (plainChild) {
    return plainChild;
  }

  if (part.mimeType === "text/html" && part.body?.data) {
    return stripHtml(decodeBase64Url(part.body.data)).trim();
  }

  return "";
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "="
  );

  return Buffer.from(padded, "base64").toString("utf8");
}

function stripHtml(value: string): string {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ");
}
