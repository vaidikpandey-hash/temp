# Frontend app shell

> Vite bootstrap, React Router tree, layout chrome. Touch this when you're adding a new route or changing app-wide providers.

Last reviewed: 2026-05

## Responsibilities

- Mount React at `#root` ([src/main.tsx](../../src/main.tsx)).
- Wrap the tree in: `QueryClientProvider` → `TooltipProvider` → toasts → `BrowserRouter` → `AuthProvider` → routes ([src/App.tsx](../../src/App.tsx)).
- Render the `Sidebar + Header + <Outlet />` shell for every authenticated page ([components/layout/MainLayout.tsx](../../src/components/layout/MainLayout.tsx)).
- Gate every authenticated route behind `<ProtectedRoute>` ([components/layout/ProtectedRoute.tsx](../../src/components/layout/ProtectedRoute.tsx)).

## Routes

| Path | Component | Notes |
|---|---|---|
| `/auth` | [Auth.tsx](../../src/pages/Auth.tsx) | Sign in / sign up. Public. |
| `/` | [Dashboard.tsx](../../src/pages/Dashboard.tsx) | Auto-refreshes every 30s. |
| `/applications` | [Applications.tsx](../../src/pages/Applications.tsx) | List + filter ESA applications. |
| `/documents` | [Documents.tsx](../../src/pages/Documents.tsx) | All documents across all apps. |
| `/document-review` | [DocumentReview.tsx](../../src/pages/DocumentReview.tsx) | The big reviewer screen. Reads `?id=` and `?app=`. |
| `/transactions` | [Transactions.tsx](../../src/pages/Transactions.tsx) | Reimbursement requests + receipt review. |
| `/audit` | [AuditSampling.tsx](../../src/pages/AuditSampling.tsx) | 10% random-sample audit batches. |
| `/providers` | [Providers.tsx](../../src/pages/Providers.tsx) | School / curriculum provider compliance. |
| `/reports` | [Reports.tsx](../../src/pages/Reports.tsx) | KPI dashboards. |
| `/email-intake` | [EmailIntake.tsx](../../src/pages/EmailIntake.tsx) | **Stub.** Placeholder page. |
| `/bulk-upload` | [BulkUpload.tsx](../../src/pages/BulkUpload.tsx) | **Stub.** Placeholder page. |
| `/admin` | [Admin.tsx](../../src/pages/Admin.tsx) | **Stub.** Placeholder page. |
| `*` | [NotFound.tsx](../../src/pages/NotFound.tsx) | 404. |

Adding a new route = add an `<Route>` in `App.tsx`, add the page file under `src/pages/`, and (if it should appear in nav) add a `NavItem` in [Sidebar.tsx](../../src/components/layout/Sidebar.tsx#L28).

## Provider ordering

The order in `App.tsx` matters:

```tsx
<QueryClientProvider client={queryClient}>
  <TooltipProvider>
    <Toaster />
    <Sonner />
    <BrowserRouter>
      <AuthProvider>
        <Routes>...</Routes>
      </AuthProvider>
    </BrowserRouter>
  </TooltipProvider>
</QueryClientProvider>
```

- `QueryClient` is created once at module scope. TanStack Query is wired up but **most pages currently bypass it** and call `supabase` directly with `useEffect` + `useState`. If you're adding new data-fetching code, prefer `useQuery` so caching and stale-time behave consistently.
- `AuthProvider` must be inside `BrowserRouter` because `useNavigate` is used elsewhere in the tree on sign-out flows.
- Two toast systems are mounted (`Toaster` from shadcn + `Sonner`). Different parts of the app use different ones; new code should prefer `sonner` (`import { toast } from 'sonner'`).

## Sidebar nav badges

The sidebar displays hardcoded badge counts on `Applications` (47) and `Document Review` (23) — see [Sidebar.tsx:30](../../src/components/layout/Sidebar.tsx#L30). These are placeholders, not live counts. When you wire them up, the real numbers are in the dashboard metrics ([applicationWorkflowService.getDashboardMetrics()](../../src/services/applicationWorkflowService.ts#L120)).

## Path aliasing

`@/*` resolves to `src/*` (configured in [vite.config.ts](../../vite.config.ts#L13) and [tsconfig.json](../../tsconfig.json)). Use it consistently — never write `../../components/...`.

## Component generation

`components.json` configures shadcn/ui for `npx shadcn-ui@latest add <component>`. Generated components land in `src/components/ui/` and **should not be edited by hand** — re-run the generator if you need a different variant.
