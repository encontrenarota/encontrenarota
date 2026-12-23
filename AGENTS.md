<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Keep optional commercial-migration types local to the admin screen and reuse the generated client; this preserves authentication and missing-table fallbacks without altering generated schema files.
- Fixed catalog data (cities, categories, plans) lives in src/lib/constants.ts; UI strings for PT/EN in src/lib/i18n.tsx — keeps copy separate from components.
- Public reads go through createServerFn with a publishable client (src/lib/public.functions.ts) so pages SSR with SEO tags.
- Business field protection (plan, verified, status reset on edits) is enforced by DB trigger, not UI — owners write directly via RLS.
- Admin removal actions use existing business RLS and cascades; unpublishing returns to pending review so the existing approval flow can restore visibility without new statuses.
- Photos bucket is private; public images use `/api/public/photos/:photoId` with publication checks, while owner/admin panels fetch bytes through `/api/photos/:photoId` with verified current ownership on each request. Owners cannot mint storage bearer links; private deletion uses the same authenticated handler to preserve file cleanup.
- Admin roles are provisioned explicitly in `user_roles`; signup never grants them. Database authorization recognizes only the authenticated, email-confirmed owner account, not a frontend email check.
- Site branding uses independent header/footer settings with admin-only writes and private originals; stable `/api/public/branding/:slot` URLs resolve the current row on every request, with bundled-logo fallbacks and removal of replaced files.
