# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Includes public pages (home, contact, privacy policy, terms), a database-backed content system with an admin content editor, and email sending (contact/signup/password flows via Supabase + a Gmail/SMTP backend setting).
- Multi-language: an Arabic privacy policy translation exists (currently still in English).
- Audience: patients/visitors plus staff who log into admin.

## Brand personality & voice

- Copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).

## Visual design & UX direction

- JSX + Tailwind classes, React hooks, lucide-react icons throughout (see `.bolt/prompt` for global design instructions).
- Footer, contact page, and legal pages consistently display contact emails at @atelierlasik.com.

## Decisions, constraints & rationale

- Workspace domain migrated from csvlasik.com to atelierlasik.com. In-app email addresses already use the new domain; keep csvlasik.com as an alias so old addresses still receive mail.
- Required mailboxes: info@, privacy@, dpo@, legal@atelierlasik.com.
- Sending mail uses a Gmail account with an app password in backend settings (2-Step Verification required). SPF: `v=spf1 include:_spf.google.com ~all`; DKIM via Google Admin; DMARC still needed. Google Cloud domains/redirects and host email settings need updating; republish site after.
- **Security fixes F1–F8 applied in code but NOT deployed; nothing is live yet.**
  - F1/F2: data-cleanup and both email senders now require signed-in admin or trusted scheduled task.
  - F3: duplicate Gmail sender deleted from project — if previously deployed, the old copy still runs and must be removed from the database service.
  - F4: account updates restricted to name/email/active/password/role; only super admin can grant/edit super admins.
  - F5: password resets enforce 12–128 chars with upper/lower/number/symbol; super admin protected.
  - F6: video IDs validated before YouTube lookup, max 50 per request.
  - F7: translation tool limited to 5,000 chars and 11 supported languages; still public (used by public pages).
  - F8: internal error details hidden from visitors, logged server-side only.
- Deployment order matters: fixes require deploying six background services (process-email-queue, reset-user-password, run-retention-policies, translate, update-user, youtube-proxy).
- Behavior change: booking confirmation emails no longer send directly from the public form; they go out when admin starts the email sender or via a scheduled job (not yet set up).
- F9 (database fix) on hold until a database is set up.
- Legacy items flagged, not yet verified: possible live `privacy@clearsightvision.com` in privacy policy DB content and `admin@clearsight.com` as admin login; two older ClearSight addresses in DB seed content.
- Tests: 79 passed / 41 failed / 3 skipped — the 41 failures predate the security work.

## Open questions & assumptions

- Is the public website domain changing along with the email domain?
- Which email does the real administrator log in with?
- Are legacy ClearSight addresses still live in admin content or Supabase email templates?
- Should the internal repo name (still "csvlasik") be renamed?
- Should the unused duplicate privacy pages be removed?

### Outstanding technical debt (unresolved)
- F1–F8 must be deployed to the database service to take effect.
- Scheduled job for the email sender not yet set up.
- Translation and video-lookup endpoints remain public with input limits but no rate limiting.
- Arabic privacy policy untranslated (still English).
- Database rules/settings and a full code pass not yet reviewed.