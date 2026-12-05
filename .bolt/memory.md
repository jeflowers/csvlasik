# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Public pages (home, contact, privacy policy, terms), database-backed content system with admin content editor, email sending (contact/signup/password flows via Supabase + Gmail/SMTP backend setting).
- Multi-language site; Arabic and Hebrew privacy policies are fully translated (Arabic with RTL layout, Hebrew with localized dates); most other non-English privacy policy translations still show English placeholder text.
- Audience: patients/visitors plus staff who log into admin.

## Brand personality & voice

- Copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).
- Auto-translated content shows a machine-translation notice; professional/native-speaker review recommended for legal text.

## Visual design & UX direction

- JSX + Tailwind classes, React hooks, lucide-react icons throughout (see `.bolt/prompt` for global design instructions).
- Privacy pages support RTL layout for Arabic; email addresses and phone numbers stay LTR within RTL text.
- Contact emails consistently display at @atelierlasik.com across footer, contact, and legal pages.
- Two main privacy policy page variants (both language-aware): the detailed page (language-switching, DB-backed if available) and a shorter page. Version numbers and email addresses intentionally remain untranslated in localized versions.
- Hebrew privacy policy verified key-for-key parity with Arabic: all 14 sections, contents list, localized dates, labels/buttons, translation notice, contact details.
- One orphaned third privacy page (nothing links to it) still has English wording and was not translated.

## Decisions, constraints & rationale

- Hebrew privacy policy already matched the Arabic version — no translation changes were needed; only version number and emails intentionally stay identical to English.
- Supabase DB verified reachable (no manual reconnect needed): policy wording and policy sections tables are completely empty — translation files are the sole source of policy text in all languages; nothing in the DB overrides them.
- DB stores only policy metadata: version "1.0", effective 17 November 2025 (displayed localized at top of page) plus acknowledgment records (who accepted which version).
- If policy wording is ever added to the DB, Arabic and Hebrew wording must be added too, or those pages would fall back to English.

## Open questions & assumptions

- Is the public website domain changing along with the email domain?
- Which email does the real administrator log in with?
- Are legacy ClearSight addresses still live in admin content or Supabase email templates?
- Should the internal repo name (still "csvlasik") be renamed?
- Should the unused orphaned English privacy page be removed or translated? (Raised with user, awaiting decision.)
- Should machine-translated legal text (Arabic, Hebrew) be reviewed by a native speaker before being treated as legally authoritative?

### Outstanding technical debt (unresolved)
- F1–F8 must be deployed to the database service to take effect.
- Scheduled job for the email sender not yet set up.
- Translation and video-lookup endpoints remain public with input limits but no rate limiting.
- Privacy policy translations for most other languages still English placeholders.
- Database rules/settings and a full code pass not yet reviewed.