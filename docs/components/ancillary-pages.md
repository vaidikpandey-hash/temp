# Ancillary pages (Admin, EmailIntake, BulkUpload, NotFound, Index)

> Routes that exist but are intentionally thin. Document them so newcomers don't grep these expecting features.

Last reviewed: 2026-05

## Stubs

### `/admin` → [Admin.tsx](../../src/pages/Admin.tsx)

26 lines. Renders a card that says *"User management, role configuration, expense categories, and system settings"*. No working features. When you build out RBAC (see ADR-0004's reversal plan), this is where the user/role management UI goes.

### `/email-intake` → [EmailIntake.tsx](../../src/pages/EmailIntake.tsx)

Placeholder. The intended feature is parsing inbound emails (e.g. attached scans from parents) into the document pipeline. The `intake_channel` enum on `documents` already has an `'email'` value waiting for it.

### `/bulk-upload` → [BulkUpload.tsx](../../src/pages/BulkUpload.tsx)

Placeholder dropzone. The intended feature is uploading a ZIP of scanned documents and fanning them out through `process-document`. Today, multi-file upload goes through the per-document UI.

## Utilities

### `/` (unused fallback) → [Index.tsx](../../src/pages/Index.tsx)

14 lines. Not wired into the router — `App.tsx` maps `/` to `Dashboard`. This file is leftover scaffolding and can be deleted.

### `*` → [NotFound.tsx](../../src/pages/NotFound.tsx)

Generic 404. Logs the bad path to `console.error` and links back to `/`.

## Adding a new page

Replace one of the stubs (or add a new one) by:

1. Creating `src/pages/<Name>.tsx`.
2. Adding a `<Route path="/...">` inside the protected branch of `App.tsx`.
3. Adding a `NavItem` to `Sidebar.tsx` if it should appear in the nav.
4. Stamping a new doc file in `docs/components/`.
