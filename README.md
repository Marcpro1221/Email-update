# Email Update Website

A responsive Next.js email notification dashboard built for Vercel. The page lets you select a configured mailbox and click refresh to display the latest email update.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The app requires `EMAIL_ACCOUNTS_JSON`. Without it, the UI shows a setup error instead of demo data.

## Vercel Deployment

1. Push this project to GitHub.
2. Import the repository in Vercel.
3. Add `EMAIL_ACCOUNTS_JSON` in Vercel Project Settings > Environment Variables.
4. Deploy.

This app uses Gmail's HTTP API, which is a better fit for Vercel serverless functions than IMAP connections.

## Environment Variable

Set `EMAIL_ACCOUNTS_JSON` to one JSON array. Each account becomes selectable in the website.

```json
[
  {
    "id": "main",
    "name": "Main Notifications",
    "email": "your-email@gmail.com",
    "provider": "gmail",
    "gmailClientId": "GOOGLE_OAUTH_CLIENT_ID",
    "gmailClientSecret": "GOOGLE_OAUTH_CLIENT_SECRET",
    "gmailRefreshToken": "GOOGLE_REFRESH_TOKEN",
    "query": "from:info@account.netflix.com newer_than:30d"
  }
]
```

The `query` field supports Gmail search syntax, such as:

- `from:alerts@example.com newer_than:7d`
- `subject:invoice newer_than:30d`
- `category:primary newer_than:14d`
