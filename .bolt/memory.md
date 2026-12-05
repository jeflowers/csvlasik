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
- Timezone handling: policy dates previously rendered a day early for US timezones; fixed.

## Decisions, constraints & rationale

- Version history reads from an existing DB table with a "change summary" field; no schema changes needed.
- Version 1.0 is the only version; only 1.0 has translated change summaries in all 11 languages — each future version needs its own translated summary or falls back to English.
- Policy wording/sections tables in Supabase DB are empty — translation files are the sole source of policy text; if wording is added to the DB, Arabic and Hebrew must be added too or those pages fall back to English.
- DB stores policy metadata: version "1.0", effective 17 November 2025 (localized display), change summaries, plus acknowledgment records.
- **DB permission tightening (applied in two rounds, not yet published/deployed):** signed-in non-admin patients can read policy text/sections/version history and insert their own acknowledgments; anonymous acknowledgment reads scoped to own visitor ID/account; policy text tables read-only except DB owner; acknowledgments insert + read-own only, admins read-all; edit/delete permissions and broad admin rules removed. Trade-off: admins must edit policy text / delete acknowledgments directly in the DB dashboard.
- Older acknowledgment records without a visitor ID are visible to admins only.
- **Known weak spot (flagged, unresolved):** DB doesn't validate that an inserted acknowledgment's visitor ID belongs to the saving person; fix was offered as a next step.
- **Admin accounts (verified after user changes):** Atelier Admin — admin@atelierlasik.com (ID 709768b1-…, super admin, active, verified, has signed in; reconfirmed at this address per user request, updated across all storage locations, no conflicts, password/verification unchanged); John Flowers — jeflowers@gmail.com (super admin, updated by user); Admin User — admin@csvlasik.com (super admin, still logs in). The view-only account admin2@csvlasik.com was deleted (no leftover records); user was told it can be recreated in User Manager if unintended. Google Workspace admin rights do not grant site admin access.
- Login page example email and Settings default admin email already show admin@atelierlasik.com; no site-side change was needed for the admin email update. Nothing published by these changes.
- Settings screen is display-only (doesn't save); outgoing email currently uses a stored Gmail sign-in whose address isn't visible; no emails sent/queued yet.

## Open questions & assumptions

- Which address should send site emails (admin@atelierlasik.com vs admin@csvlasik.com)? Whichever is chosen needs a Google app password. Note: aladmin@atelierlasik.com does not exist.
- Did the user intend to delete the view-only admin2@csvlasik.com account, or recreate it?
- Is the public website domain changing along with the email domain?
- Are legacy ClearSight addresses still live in admin content or Supabase email templates? Should the internal repo name (still "csvlasik") be renamed? Should the Admin User account (admin@csvlasik.com) be migrated to an @atelierlasik.com address or removed?
- Should the unused orphaned English privacy page be removed or translated?
- Should machine-translated legal text (Arabic, Hebrew) be reviewed by a native speaker before being treated as legally authoritative?

### Outstanding technical debt (unresolved)
- DB permission changes must be deployed to the database service to take effect; nothing deployed yet.
- Visitor-ID ownership validation on acknowledgment inserts still missing.
- Scheduled job for the email sender not yet set up.
- Translation and video-lookup endpoints remain public with input limits but no rate limiting.
- Privacy policy translations for most other languages still English placeholders.
- Database rules/settings and a full code pass not yet fully reviewed (privacy tables now tightened).
- Version history section implemented but not visually verified on screen; test suite has 41 pre-existing failures (unchanged by this work).
- Future policy versions each need a translated change summary added per language.