# ATC BK-2313: rejectRepositoryUrlSaveForNonAdmin

| Field | Value |
|-------|-------|
| Component | `ProjectsApi` (`tests/components/api/ProjectsApi.ts`) |
| Decorator | `@atc('BK-2313')` |
| Fixture | `{ api }` |
| Test file | `tests/integration/projects/refuseRepositoryUrlSaveByNonAdmin.test.ts` |
| Parameterized by | role: `member`, `viewer` (loop in the test file) |

## Signature

```typescript
rejectRepositoryUrlSaveForNonAdmin(args: { projectId: string, currentUrl: string, newUrl: string }): Promise<[APIResponse, ErrorEnvelope, ProjectRepositorySettingsPutBody]>
```

## Precondition contract (test-level)

1. `useIdentity(api, 'owner', { withSession: true })`, `api.clearAuthToken()`.
2. `saveRepositorySettings(projectId, { repository_url: currentUrl })`; the test asserts the stored value equals `currentUrl` (precondition guard, not the outcome).
3. `useIdentity(api, role, { withSession: true })`, `api.clearAuthToken()` (cookie-only actor, so the capability gate cannot be the refuser).

## Action

`PUT /projects/{projectId}/repository-settings` with `{ repository_url: newUrl }`.

## Fixed assertions (inside the ATC)

| # | Assertion | Why |
|---|-----------|-----|
| 1 | `response.status() === 403` | TC expected result |
| 2 | `body.error.code === 'forbidden'` | Error envelope contract |
| 3 | `body.error.details.reason === 'admin_required'` | Attributes the 403 to the role guard, not the capability gate |
| 4 | GET same project, same session: status 200 and `repository_settings.repository_url === currentUrl` | TC expected result "stored value unchanged" (KATA Rule 7: confirming GET inside the ATC) |

## Lying-test check (Phase 3)

Flip assertion 4 to expect `newUrl`, and separately flip assertion 3 to `'missing_capability'`: both runs must go red against staging. Revert after.
