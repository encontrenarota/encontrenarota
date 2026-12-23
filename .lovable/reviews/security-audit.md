# Security audit — Encontre na Rota

## Applied and verified

The active Drizzle journal now includes three additive security migrations, verified against live database state:

- `0010_owner_only_admin_registered.sql`: registers the owner-only protection already present outside Drizzle, strengthens admin recognition to require the authenticated owner account with confirmed email, recreates the role-assignment guard, validates photo storage paths, removes public banner bucket listing, and revokes unnecessary internal-function execution.
- `0011_photo_storage_business_ownership.sql`: associates private photo file access with the current business owner instead of the original uploader.
- `0012_qualify_photo_storage_object_name.sql`: explicitly qualifies the storage object's path in those policies; this supersedes the ambiguous name reference in the preceding migration.

No old journal entry was overwritten and no previously journaled migration was replayed. The database now records 13 applied migrations. Exactly one administrator exists, belonging to the confirmed proprietor account. All 13 public application tables have RLS enabled. Every public SECURITY DEFINER function has a fixed public search path. No anonymous policy calls the now-restricted admin/ownership helpers. Public published content remains readable.

## Server and code changes

- `src/routes/api/public/photos/$photoId.ts`: validates the business namespace before using the private-bucket download client, in addition to public-row RLS.
- `src/lib/photo-access.ts`: shared path validator.
- `src/test/photo-access.test.ts`: matching-business, mismatched-business, and path-traversal tests.
- `scripts/security-check.py`: repeatable live checks with explicit temporary records and ordinary/admin sessions.
- `AGENTS.md`: records database-enforced owner-only administration.
- Generated database types, migration snapshots and journal are updated by the migration tool.

## Checks completed

- 27 unit/regression tests passed.
- Live ordinary account: admin UI, transfer RPC, plan expiry RPC, anonymous draft reads, plan escalation and wrong-business photo paths blocked.
- Live owner account: its pending business remains editable; photo upload, signing and deletion succeed.
- Live administrator: owner role recognized, administrative reads allowed, temporary businesses removed by exact returned IDs.
- Public photo route: published image returns 200 with no-store; malformed ID returns 404.
- Build log: build OK after changes.
- Basic security scan: no issues found at the time it ran. The subsequent deep scan completed with two warnings, detailed below.
- Credential pattern scan: 384 historical text blobs checked; no private key, service-role JWT, opaque secret-key or AWS key patterns found. This is a pattern check, not proof that arbitrary strings cannot be credentials.

## Unfinished — do not report the entire audit complete

### Historical files outside the active journal

`0007_manual_plan_payments_and_expiry.sql`, `0008_commercial_banners.sql`, `0009_commercial_banner_mobile_image.sql`, `0010_plan_charge_tracking.sql`, and the original `0011_owner_only_admin.sql` remain historical, unlisted files. Their application objects were already present before this work. The current stronger owner-only protection is now independently registered and verified in `0010_owner_only_admin_registered.sql`; the original 0011 file itself was NOT retroactively added to the journal.

The migration-history inspection refuses automatic reconciliation because there is no unique historical tree matching the applied database rows. No safe repair plan was supplied. Do not edit the managed journal/snapshots, manufacture applied-history rows, delete these files, or replay the old commercial SQL: it includes seed data and outdated permissions. A supported migration-history repair with verified historical evidence is still required to reconcile these legacy files. The active journal and its 13 applied records remain consistent.

### Environment file ignore rules

The tracked `.env` contains public deployment configuration; no private credentials were found there. It was preserved to avoid breaking builds. Adding `.env`/`.env.*` to `.gitignore` was refused because that file is platform-managed. Neither `.gitignore` nor tracking of `.env` was changed. The user must make the ignore change through their repository tooling; confirm the platform's generated deployment configuration remains available before untracking `.env`. New private credentials belong in Project Settings → Secrets, never in VITE-prefixed variables.

### Deep scan

The deep scan completed with two warnings. Its source snapshot is marked out of date relative to the changes saved during the security implementation, so it is not a full verification of the final code. Both cited behaviors were checked against the current source or live function definitions:

- `lov_finding_260f060d48345b72`: five-minute signed private photo links remain usable until their expiry, including briefly after a business transfer. Current-owner storage access prevents minting new links after transfer, but does not invalidate links already issued. Immediate revocation would require changing private photo delivery; this remains open pending the owner's decision. Public photo routes separately recheck publication on every request.
- `lov_finding_8f16911208d69d1a`: `get_business_event_report` checks ownership and the stored premium plan but not the latest subscription expiry. The expiry routine unpublishes a business without clearing its plan. Enforcing expiry on daily reports changes commercial entitlement behavior, explicitly outside the approved security-only scope; this remains open pending the owner's rule.

No critical findings were reported in this deep scan. Neither warning was fixed or ignored in response to the completion notification. The basic database scan and app-MCP checks report no findings; the historical dependency scan is not current and is not a new dependency security assurance.

## Selected warning fixes — December 23

The owner explicitly requested fixing only the two warnings above. `0013_private_photo_access_and_report_expiry.sql` is registered, applied and verified in the live database. Earlier historical-file and environment-ignore blockers remain untouched.

- Private panel photos now fetch image bytes with a verified session through `/api/photos/:photoId`. Every GET and DELETE checks current ownership or a verified administrator role. No signed storage link is returned. Storage SELECT/DELETE policies for ordinary owners were removed to stop direct link signing; uploads remain allowed and authenticated deletion preserves file cleanup. Admin storage privileges and public publication-checking URLs are unchanged.
- All 20 stored photo files were copied to new paths, their image bytes compared for equality, and originals removed. Old source objects remaining: zero. Nineteen recorded old signed links were tested against the origin with a cache nonce and denied. Cached copies previously delivered may remain outside application control; downloaded images cannot be recalled. New private reads use no-store and require a current session rather than a transferable storage link.
- Daily reports now require a non-expired latest subscription for non-admin premium owners. Latest ordering is deterministic by creation timestamp and ID. No subscription row preserves manually granted plans; expires-today is valid. Totals and admin access remain unchanged. No real business plan or subscription was changed.
- `src/test/private-photos.test.ts` tests invalid/missing sessions, byte delivery, same-session denial immediately after transfer, old-owner deletion denial, current-owner deletion and admin access.
- `scripts/selected-security-check.py` exercises the running panel, upload and signing denial, same-session read/delete rejection after transfer, expired/renewed/expires-today/latest-record report rules, manual plans and admin access. All temporary records and files were removed by exact returned identifiers.
- 34 unit tests passed; build log reports build OK.
- The real administrator panel photo was visually checked after rotation; both private administrator and public published photo requests succeeded. Both selected findings were marked fixed through the security finding manager; no other finding was fixed or ignored.
