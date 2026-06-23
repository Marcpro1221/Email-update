"use client";

import {
  Bell,
  ChevronDown,
  Clock3,
  Inbox,
  Loader2,
  Mail,
  RefreshCw
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type PublicEmailAccount = {
  id: string;
  name: string;
  email: string;
  provider: "gmail";
  query?: string;
};

type LatestEmail = {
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

type AccountsResponse = {
  accounts: PublicEmailAccount[];
  error?: string;
};

type LatestResponse = {
  message: LatestEmail | null;
  error?: string;
};

export default function Home() {
  const [accounts, setAccounts] = useState<PublicEmailAccount[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState<LatestEmail | null>(null);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingLatest, setLoadingLatest] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      try {
        const response = await fetch("/api/accounts", { cache: "no-store" });
        const data = (await response.json()) as AccountsResponse;

        if (!response.ok) {
          throw new Error(data.error || "Unable to load accounts.");
        }

        if (!active) {
          return;
        }

        setAccounts(data.accounts);
        setSelectedId(data.accounts[0]?.id || "");
      } catch (requestError) {
        if (!active) {
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load accounts."
        );
      } finally {
        if (active) {
          setLoadingAccounts(false);
        }
      }
    }

    loadAccounts();

    return () => {
      active = false;
    };
  }, []);

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === selectedId),
    [accounts, selectedId]
  );

  async function loadLatest() {
    if (!selectedId) {
      return;
    }

    setLoadingLatest(true);
    setError("");

    try {
      const response = await fetch(
        `/api/latest?accountId=${encodeURIComponent(selectedId)}`,
        { cache: "no-store" }
      );
      const data = (await response.json()) as LatestResponse;

      if (!response.ok) {
        throw new Error(data.error || "Unable to fetch latest email.");
      }

      setMessage(data.message);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to fetch latest email."
      );
    } finally {
      setLoadingLatest(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Bell size={23} />
          </div>
          <div className="brand-copy">
            <h1>Email Updates</h1>
            <p>View the newest notification from a selected inbox.</p>
          </div>
        </div>

        <div
          className="status-pill"
          aria-label={accounts.length > 0 ? "Live mailbox configured" : "Mailbox setup needed"}
        >
          <span className="status-dot" />
          {accounts.length > 0 ? "Live mailbox" : "Setup needed"}
        </div>
      </header>

      <section className="dashboard" aria-label="Email update dashboard">
        <aside className="panel control-panel">
          <h2 className="panel-title">
            <Inbox size={19} />
            Select email
          </h2>

          <div className="field">
            <label htmlFor="account">Email account</label>
            <div className="select-wrap">
              <select
                id="account"
                value={selectedId}
                onChange={(event) => {
                  setSelectedId(event.target.value);
                  setMessage(null);
                  setError("");
                }}
                disabled={loadingAccounts || accounts.length === 0}
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} />
            </div>
          </div>

          <div className="account-meta">
            <div>
              <strong>{selectedAccount?.email || "No account loaded"}</strong>
            </div>
            <div>{selectedAccount?.query || "Latest Gmail message"}</div>
          </div>

          <button
            className="refresh-button"
            type="button"
            onClick={loadLatest}
            disabled={loadingAccounts || loadingLatest || !selectedId}
          >
            {loadingLatest ? (
              <Loader2 className="spin" size={19} />
            ) : (
              <RefreshCw size={19} />
            )}
            {loadingLatest ? "Checking inbox" : "Get latest update"}
          </button>
        </aside>

        <section className="panel message-panel" aria-live="polite">
          {message ? (
            <>
              <div className="message-header">
                <div>
                  <h2>{message.subject}</h2>
                  <p>{message.accountName}</p>
                </div>
                <div className="message-time">
                  <Clock3 size={17} />
                  {formatDate(message.date)}
                </div>
              </div>

              <div className="message-body">
                {error ? <div className="error-box">{error}</div> : null}

                <div className="detail-grid">
                  <div className="detail-box">
                    <span>From</span>
                    <p>{message.from}</p>
                  </div>
                  <div className="detail-box">
                    <span>To</span>
                    <p>{message.to}</p>
                  </div>
                </div>

                <article className="notification-text">
                  {message.body || message.snippet || "No message content found."}
                </article>
              </div>
            </>
          ) : (
            <div className="placeholder">
              <div className="placeholder-inner">
                <div className="placeholder-icon" aria-hidden="true">
                  <Mail size={28} />
                </div>
                <h2>{loadingAccounts ? "Loading accounts" : "No update selected"}</h2>
                <p>
                  {loadingAccounts
                    ? "Email accounts are being prepared."
                    : "Choose an email account, then click the button to display the latest notification."}
                </p>
                {error ? <div className="error-box">{error}</div> : null}
              </div>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}
