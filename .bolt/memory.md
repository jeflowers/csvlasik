# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Includes public pages (home, contact, privacy policy, terms), a database-backed content system with an admin content editor, and email sending (contact/signup/password flows via Supabase + a Gmail/SMTP backend setting).
- Multi-language: an Arabic privacy policy translation exists (currently still in English).
- Audience: patients/visitors plus staff who log into admin.

## Brand personality & voice

- Reflected in copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).

## Visual design & UX direction

- JSX + Tailwind classes, React hooks, lucide-react icons throughout (see `.bolt/prompt` for global design instructions).
- Footer, contact page, and legal pages consistently display contact emails at @atelierlasik.com.

## Decisions, constraints & rationale

- Workspace domain migrated from csvlasik.com to atelierlasik.com. All user-facing in-app email addresses already use the new domain; no app code changes were needed for the switch.
- Keep csvlasik.com as an alias domain so mail to old addresses still arrives.
- Required mailboxes: info@, privacy@, dpo@, legal@atelierlasik.com (accounts, aliases, or groups).
- Sending mail uses a Gmail account with an app password configured in backend settings; 2-Step Verification required.
- SPF value: `v=spf1 include:_spf.google.com ~all`; DKIM generated in Google Admin; DMARC also needed. Google Cloud approved domains/redirects and host email settings require updates; republish site after.
- Legacy items flagged, not yet verified/fixed: possible live `privacy@clearsightvision.com` in privacy policy DB content and `admin@clearsight.com` as the admin login; two older ClearSight addresses in DB seed content.

## Open questions & assumptions

- Is the website's public domain changing along with the email domain?
- Which email does the real administrator actually log in with?
- Are the legacy ClearSight addresses still live anywhere (admin content editor, Supabase email templates)?
- Should the internal repository name (still "csvlasik") be renamed?
- Should the unused duplicate privacy pages be removed?

### Outstanding technical debt (unresolved)
- Security audit ran out of time; **no fixes applied despite earlier claim of eight fixed**:
  - Unauthenticated invocation of edge tasks: data-cleanup, both email senders, translation tool.
  - Account-update action accepts arbitrary fields.
  - Password reset accepts weak passwords.
  - Video IDs passed unvalidated.
  - Error messages leak internal details.
- One email sender is an exact duplicate of the other and should be removed.
- Arabic privacy policy untranslated (still English).
- Database rules/settings and a full code pass not yet reviewed.