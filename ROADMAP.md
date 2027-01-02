# Apus Library Roadmap

Updated 2027-01-02. Task numbers are stable; priority order is independent of task number.

## Current priority — AI book recognition and bookshelf scanner

The scanner is now the next major feature. The architecture and evaluation plan are documented in [Bookshelf Scanner analysis](docs/BOOKSHELF_SCANNER_ANALYSIS.md).

- [x] 020.1 — Scanner UI foundation and mock provider (manual acceptance completed, PR #14 merged)
- [ ] 020.2 — Real vision provider proof of concept and cost/security controls (implemented; quota migration, Preview configuration and live acceptance pending)
- [ ] 021.1 — Multi-book shelf recognition and Hungarian accuracy evaluation
- [ ] 021.2 — Review and duplicate checks
- [ ] 021.3 — Safe batch saving
- [ ] 021.4 — Mobile polish and integration acceptance

No paid provider, schema migration or production scanner activation in 020.1. Each increment has its own small PR and manual acceptance.

## Existing foundation

- Tasks 001–006: core library, auth, catalog improvements, maintenance, dashboard and filters; previously approved changes merged through 006.4.
- Follow-up verification: complete end-to-end production password recovery (including setting a new password and login) if not already done. Do not treat preview email delivery alone as proof.

## Deferred roadmap

Retained from the previous planning conversation; scope and existing implementation must be checked before opening each task.

- 007 — Author browsing and author book lists
- 008 — Publisher metadata and filtering
- 009 — Book language metadata and filtering
- 010 — Category management
- 011 — Series improvements
- 012 — Reading status and multiple reading dates
- 013 — Ratings and recommendation flag
- 014 — Random book, optionally filtered by category
- 015 — Book cover improvements (cover upload already exists; reassess scope)
- 016 — Bulk editing
- 017 — Extended statistics
- 018 — ISBN support
- 019 — Metadata and cover lookup

## Workflow

Keep the existing Next.js / Supabase / Vercel stack. Small feature branches, targeted checks, Preview/manual acceptance and merge only after approval. Keep HU/EN and mobile usability. Reuse existing validation/authentication/duplicate logic, preserve RLS, and keep recurring operating costs low.
