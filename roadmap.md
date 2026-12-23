# Current security work

- [x] Apply and verify registered owner-only database authorization.
- [x] Audit RLS, privileged functions, triggers and public media routes.
- [x] Restrict photo paths and current-owner storage access without changing establishment data.
- [x] Check credentials in source/history; preserve public environment configuration.
- [x] Run regression tests and live ordinary/admin/public checks; remove temporary data.
- [ ] Reconcile five legacy unlisted migration files — blocked: history tool supplies no safe repair plan.
- [ ] Add environment ignore rules — blocked: .gitignore is platform-managed; requires user repository change.
- [x] Read the completed deep scan and verify its two warnings against current code/database definitions.
- [ ] Decide whether existing private photo links require immediate revocation after transfer — awaits owner decision.
- [ ] Decide whether expired subscriptions must block detailed reports — commercial rule outside the approved scope; awaits owner decision.
