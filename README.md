# 📚 Apus Library

Modern personal library management application.

## Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- Supabase
- Vercel

## Features

- Search books
- Add/Edit/Delete
- Authentication
- Responsive UI
- Statistics

## Password recovery configuration

- Set a server-only `PASSWORD_RECOVERY_SECRET` (at least 32 characters of random data) in Vercel Preview and Production and in local `.env.local` if testing locally. Do not commit the value or prefix it with `NEXT_PUBLIC_`. Generate a random secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- Redeploy after setting the variable. Recovery fails closed if the secret is missing.
- In Supabase Auth URL Configuration allow the exact trusted deployment origins followed by `/auth/recovery`. Keep the recovery email redirect pointed at that route, not `/login` or `/dashboard`. PKCE links must be opened in the originating browser; token-hash verification is also supported.
- The application requires a signed, session-bound recovery grant for the reset page and server action. The grant expires after 15 minutes. This is an application-level check; review Supabase's own password-change and reauthentication policy separately if you need provider-level restrictions.

## Development roadmap

- [Roadmap](ROADMAP.md)
- [Bookshelf Scanner integration analysis and implementation plan](docs/BOOKSHELF_SCANNER_ANALYSIS.md)
