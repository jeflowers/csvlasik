# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Public pages (home, contact, privacy policy, terms), database-backed content system with admin content editor, email sending (contact/signup/password flows via Supabase + Gmail/SMTP backend setting).
- Multi-language site (11 languages); Arabic and Hebrew privacy policies are fully translated (Arabic RTL, Hebrew localized dates); most other non-English privacy policy translations still show English placeholder text.
- Audience: patients/visitors plus staff who log into admin.
- Privacy policy page includes a collapsible "Version history" section — timeline of past versions with effective date, change summary, "Current" and "Re-acknowledgment required" badges; linked from the table of contents.

## Brand personality & voice

- Copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).
- Auto-translated content shows a machine-translation notice; professional/native-speaker review recommended for legal text.

## Visual design & UX direction

- JSX + Tailwind classes, React hooks, lucide-react icons throughout (see `.bolt/prompt` for global design instructions).
- Privacy pages support RTL layout for Arabic (and Hebrew); version history layout flips for RTL; emails/phones stay LTR within RTL text.
- Contact emails consistently display at @atelierlasik.com across footer, contact, and legal pages.
- Two main privacy policy page variants (both language-aware): the detailed DB-backed page (with version history) and a shorter page. Version numbers and emails intentionally remain untranslated.
- Hebrew privacy policy verified key-for-key parity with Arabic (14 sections, contents list, localized dates, labels, notice, contacts).
- One orphaned third privacy page (nothing links to it) still English and untranslated.
- Timezone handling: policy dates (effective date, "last updated", version history) previously rendered a day early for US timezones; fixed.

## Decisions, constraints & rationale

- Version history reads from an existing DB table with a "change summary" field; no schema changes needed.
- Version 1.0 is the only version; only 1.0 has translated change summaries in all 11 languages — each future version needs its own translated summary or falls back to English.
- Policy wording and policy sections tables in Supabase DB are empty — translation files are the sole source of policy text in all languages. If wording is ever added to the DB, Arabic and Hebrew must be added too, or those pages fall back to English.
- DB stores policy metadata: version "1.0", effective 17 November 2025 (localized display), change summaries, plus acknowledgment records.
- **Done — DB permission changes applied (not yet published):**
  - Signed-in non-admin patients can read policy text, sections, and version history, and can insert acknowledgment records (own account only, insert-only).
  - Anonymous visitor acknowledgments are now scoped: visitors can only read records matching their visitor ID or signed-in account; the old "anyone can read all" rule is removed and confirmed active in the DB.
  - App code unchanged by these changes; the acknowledge button only writes (no read-back), so it still works. Admins retain full read access for compliance.
  - Side effect: older records saved without a visitor ID are now visible to admins only.
- **Known weak spot (flagged):** the DB does not validate that the visitor ID on a newly inserted acknowledgment belongs to the saving person — a record could be filed under another visitor's ID. Tightening this was offered as a next step.

## Open questions & assumptions

- Is the public website domain changing along with the email domain?
- Which email does the real administrator log in with?
- Are legacy ClearSight addresses still live in admin content or Supabase email templates?
- Should the internal repo name (still "csvlasik") be renamed?
- Should the unused orphaned English privacy page be removed or translated?
- Should machine-translated legal text (Arabic, Hebrew) be reviewed by a native speaker before being treated as legally authoritative?

### Outstanding technical debt (unresolved)
- F1–F8 must be deployed to the database service to take effect.
- Scheduled job for the email sender not yet set up.
- Translation and video-lookup endpoints remain public with input limits but no rate limiting.
- Privacy policy translations for most other languages still English placeholders.
- The four privacy tables' underlying access settings are broader than the app needs; rules currently block the excess, but could be tightened.
- Database rules/settings and a full code pass not yet reviewed.
- Version history section implemented but not visually verified on screen; test suite has 41 pre-existing failures (unchanged by this work).
- Future policy versions each need a translated change summary added per language.