# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Public pages (home, contact, privacy policy, terms), database-backed content system with admin content editor, email sending (contact/signup/password flows via Supabase + Gmail/SMTP backend setting).
- Multi-language site (11 languages); Arabic and Hebrew privacy policies are fully translated (Arabic RTL, Hebrew localized dates); most other non-English privacy policy translations still show English placeholder text.
- Audience: patients/visitors plus staff who log into admin.
- New: privacy policy page now includes a collapsible "Version history" section for visitors — a timeline of past versions with effective date, change summary, "Current" badge, and "Re-acknowledgment required" badge where applicable; linked from the table of contents.

## Brand personality & voice

- Copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).
- Auto-translated content shows a machine-translation notice; professional/native-speaker review recommended for legal text.

## Visual design & UX direction

- JSX + Tailwind classes, React hooks, lucide-react icons throughout (see `.bolt/prompt` for global design instructions).
- Privacy pages support RTL layout for Arabic (and Hebrew); version history layout is built to flip for RTL; emails/phones stay LTR within RTL text.
- Contact emails consistently display at @atelierlasik.com across footer, contact, and legal pages.
- Two main privacy policy page variants (both language-aware): the detailed DB-backed page (now with version history) and a shorter page. Version numbers and emails intentionally remain untranslated.
- Hebrew privacy policy verified key-for-key parity with Arabic (14 sections, contents list, localized dates, labels, notice, contacts).
- One orphaned third privacy page (nothing links to it) still English and untranslated.
- Timezone handling: dates on the policy page previously rendered a day early for US timezones; fixed for effective date, "last updated", and version history dates.

## Decisions, constraints & rationale

- Version history reads from an existing publicly-known DB table with a "change summary" field; no schema changes needed.
- Version 1.0 is the only version; the section explains future updates will appear there. Only version 1.0 has translated change summaries in all 11 languages — each future version needs its own translated summary or falls back to English.
- Supabase DB verified reachable: policy wording and policy sections tables are completely empty — translation files are the sole source of policy text in all languages; nothing in the DB overrides them.
- DB stores policy metadata: version "1.0", effective 17 November 2025 (displayed localized), change summaries, plus acknowledgment records (who accepted which version).
- If policy wording is ever added to the DB, Arabic and Hebrew wording must be added too, or those pages fall back to English.
- A needed DB permission change (let signed-in non-admin users read the version records) was deliberately NOT applied — awaiting user approval; a fix file attempt also failed to save.

## Open questions & assumptions

- **Pending decision:** apply the DB read-permission fix so signed-in non-admin patients can read version records? Currently they see empty history, fallback version text, and a disabled Acknowledge button (that last issue predates this change).
- Is the public website domain changing along with the email domain?
- Which email does the real administrator log in with?
- Are legacy ClearSight addresses still live in admin content or Supabase email templates?
- Should the internal repo name (still "csvlasik") be renamed?
- Should the unused orphaned English privacy page be removed or translated? (Awaiting decision.)
- Should machine-translated legal text (Arabic, Hebrew) be reviewed by a native speaker before being treated as legally authoritative?

### Outstanding technical debt (unresolved)
- F1–F8 must be deployed to the database service to take effect.
- Scheduled job for the email sender not yet set up.
- Translation and video-lookup endpoints remain public with input limits but no rate limiting.
- Privacy policy translations for most other languages still English placeholders.
- Database rules/settings and a full code pass not yet reviewed.
- Version history section implemented but not visually verified on screen; test suite has 41 pre-existing failures (unchanged by this work).
- Future policy versions each need a translated change summary added per language.