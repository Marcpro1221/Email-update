import { NextRequest, NextResponse } from "next/server";
import { getEmailAccounts } from "@/lib/emailAccounts";
import { fetchLatestGmailMessage } from "@/lib/gmail";

export const dynamic = "force-dynamic";
export const maxDuration = 10;

export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get("accountId");

  if (!accountId) {
    return NextResponse.json(
      { error: "Missing accountId query parameter." },
      { status: 400 }
    );
  }

  try {
    const accounts = getEmailAccounts();

    if (accounts.length === 0) {
      return NextResponse.json(
        {
          error:
            "No live email accounts configured. Add EMAIL_ACCOUNTS_JSON in your environment variables."
        },
        { status: 500 }
      );
    }

    const account = accounts.find((item) => item.id === accountId);

    if (!account) {
      return NextResponse.json(
        { error: "Selected email account was not found." },
        { status: 404 }
      );
    }

    const message = await fetchLatestGmailMessage(account);

    return NextResponse.json({
      message
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to fetch the latest email update."
      },
      { status: 500 }
    );
  }
}
