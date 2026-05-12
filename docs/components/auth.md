# Auth

> Supabase email/password auth, wrapped in a React context. Single sign-in page; every other route is gated.

Last reviewed: 2026-05

## Pieces

| Where | What |
|---|---|
| [src/hooks/useAuth.tsx](../../src/hooks/useAuth.tsx) | `AuthProvider` context + `useAuth()` hook. Subscribes to `supabase.auth.onAuthStateChange`. |
| [src/components/layout/ProtectedRoute.tsx](../../src/components/layout/ProtectedRoute.tsx) | Redirects to `/auth` when no session. Renders a spinner while `loading`. |
| [src/pages/Auth.tsx](../../src/pages/Auth.tsx) | Sign in / sign up form. Toggle controlled by local state. Min password length 6. |

## State exposed by `useAuth()`

```ts
{
  user: User | null,        // Supabase auth user
  session: Session | null,  // active session (incl. access token)
  loading: boolean,         // true until first auth state event arrives
  signIn(email, password): Promise<{ error: Error | null }>,
  signUp(email, password): Promise<{ error: Error | null }>,
  signOut(): Promise<void>,
}
```

The hook throws if you call it outside `<AuthProvider>`.

## Initialization sequence

```mermaid
sequenceDiagram
    participant App
    participant AP as AuthProvider
    participant SB as supabase.auth
    App->>AP: mount
    AP->>SB: onAuthStateChange(listener)  %% listener FIRST
    AP->>SB: getSession()                  %% THEN check existing
    SB-->>AP: SIGNED_IN / no session
    AP->>AP: setUser(), setLoading(false)
```

The ordering — subscribe first, *then* read — is intentional. It's a documented Supabase footgun: if you read first and subscribe second, a refresh event during the gap is dropped. See [useAuth.tsx:21-37](../../src/hooks/useAuth.tsx#L21-L37).

## Sign-up flow

`signUp` sets `emailRedirectTo: ${window.location.origin}/` so confirmation links return to the dashboard. **Email confirmation is on** in the default Supabase config — users must click the link before they can sign in. For local dev, find the link in the Inbucket UI at [http://127.0.0.1:54324](http://127.0.0.1:54324).

## Limitations

- No password reset flow yet.
- No role-based access control — every signed-in user has the same permissions (see ADR-0004).
- No MFA.
- Session is persisted to `localStorage` ([client.ts:16](../../src/integrations/supabase/client.ts#L16)). Logging out clears it.
