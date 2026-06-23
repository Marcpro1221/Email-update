import { NextResponse } from "next/server";
import { getEmailAccounts, toPublicAccount } from "@/lib/emailAccounts";

export const dynamic = "force-dynamic";

export async function GET() {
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

    return NextResponse.json({
      accounts: accounts.map(toPublicAccount)
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load email accounts."
      },
      { status: 500 }
    );
  }
}
