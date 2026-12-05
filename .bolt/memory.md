# Project memory

## Product intent & audience

- Production website for Atelier LASIK (formerly ClearSight Vision / csvlasik.com), built on Vite + React.
- Public pages (home, contact, privacy policy, terms), database-backed content system with admin content editor, email sending (contact/signup/password flows via Supabase + Gmail/SMTP backend setting).
- Multi-language site (11 languages); Arabic and Hebrew privacy policies are fully translated (Arabic RTL, Hebrew localized dates); most other non-English privacy policy translations still show English placeholder text.
- Audience: patients/visitors plus staff who log into admin.
- Privacy policy page includes a collapsible "Version history" section with effective date, change summary, "Current" / "Re-acknowledgment required" badges.

## Brand personality & voice

- Copy tone: professional, patient-facing, privacy-conscious (privacy policy, DPO/legal contacts surfaced).
- Auto-translated content shows a machine-translation notice; native-speaker review recommended for legal text.

## Visual design & UX direction

- JSX + Tailwind, React hooks, lucide-react icons throughout (see `.bolt/prompt`).
- Privacy pages support RTL for Arabic/Hebrew; version history layout flips for RTL; emails/phones stay LTR within RTL text.
- Contact emails display at @atelierlasik.com across footer, contact, and legal pages.
- Two language-aware privacy page variants: detailed DB-backed page (with version history) and a shorter page; version numbers and emails intentionally untranslated.
- Hebrew privacy policy verified key-for-key parity with Arabic (14 sections, localized dates, notice, contacts).
- One orphaned third privacy page (nothing links to it) still English/untranslated.
- Timezone bug (policy dates a day early for US) fixed.

## Decisions, constraints & rationale

- **User's stated purpose for Google Workspace:** email support for atelierlasik.com — the site's email needs are the primary driver.
- Site email already flows through Google's mail servers (Gmail/SMTP); Workspace fits with no rebuild needed. Nothing has been sent yet.
- Site emails send from **noreply@atelierlasik.com**; Google only honors this if it's the sending mailbox or an alias on it, else the sender is rewritten to the mailbox's own address.
- Patient-facing emails direct replies to **info@atelierlasik.com** — that address must exist in Workspace (mailbox, alias, or group) or replies bounce.
- Setup plan communicated to user (nothing changed yet): pick a sending mailbox with noreply@/info@ as aliases → enable 2-Step Verification → create app password (to be stored in Bolt secret settings, never pasted in chat) → enable SPF/DKIM/DMARC in Workspace admin → optionally point Bolt's Auth email settings (SMTP port 465) at the same mailbox so signup/password emails come from atelierlasik.com.
- Google sign-in for patients doesn't depend on Workspace; offered removal if unwanted.
- Version history reads from an existing DB table with a change-summary field; no schema changes.
- Version 1.0 is the only version; only 1.0 has translated change summaries in all 11 languages — future versions need per-language summaries or English fallback.
- Policy wording/sections tables in Supabase are empty — translation files are the sole source of policy text; DB additions would need Arabic/Hebrew too.
- DB stores policy metadata: version "1.0", effective 17 Nov 2025 (localized display), change summaries, acknowledgment records.
- **DB permission tightening (two rounds, not yet deployed):** signed-in non-admins read policy text/history and insert own acknowledgments; anonymous acknowledgment reads scoped to own visitor ID/account; policy text tables read-only except DB owner; acknowledgments insert + read-own, admins read-all; edit/delete permissions removed — admins must edit policy text / delete acknowledgments in the DB dashboard.
- Older acknowledgments without a visitor ID are admin-visible only.
- **Known weak spot (unresolved):** DB doesn't validate that an inserted acknowledgment's visitor ID belongs to the saving person.
- **Admin accounts (verified):** Atelier Admin — admin@atelierlasik.com (super admin, active, verified; reconfirmed at this address, updated across all storage locations, no conflicts); John Flowers — jeflowers@gmail.com (super admin, updated by user); Admin User — admin@csvlasik.com (super admin, still logs in). View-only admin2@csvlasik.com was deleted (can be recreated in User Manager if unintended). Google Workspace admin rights do not grant site admin access.
- Login page example email and Settings default admin email already show admin@atelierlasik.com; no site-side change needed for the admin email update. Nothing published.

## Open questions & assumptions

- **Which mailbox should send site emails?** (Awaiting user's choice + app password signal; aladmin@atelierlasik.com doesn't exist.)
- Does the user want the automatic email-sending schedule set up after the mailbox/app password is in place?
- Was deleting admin2@csvlasik.com intentional, or should it be recreated?
- Is the public website domain changing along with the email domain?
- Are legacy ClearSight addresses still in admin content or Supabase email templates? Rename the repo ("csvlasik")? Migrate or remove Admin User (admin@csvlasik.com)?
- Remove or translate the orphaned English privacy page?
- Should machine-translated legal text be reviewed by a native speaker before being legally authoritative?
- Optional Auth email settings change (port 465, atelierlasik.com sender) — not yet decided.

### Outstanding technical debt (unresolved)
- DB permission changes must be deployed to take effect; nothing deployed.
- Visitor-ID ownership validation on acknowledgment inserts missing.
- Email sender: mailbox/app password/Workspace DNS not yet configured; scheduled sending job not set up; outgoing Gmail sign-in address currently invisible in the display-only Settings screen.
- Translation and video-lookup endpoints public with input limits, no rate limiting.
- Privacy policy translations for most languages still English placeholders.
- Full DB rules/code review incomplete (privacy tables now tightened).
- Version history section not visually verified on screen; test suite has 41 pre-existing failures.
- Future policy versions each need translated change summaries per language.