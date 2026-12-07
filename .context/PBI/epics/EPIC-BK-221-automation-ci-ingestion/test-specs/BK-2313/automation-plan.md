# Test Automation Plan: BK-2313

> TC: BK-2313 (BK-228 TC22): should refuse member and viewer saving the repository URL
> Type: integration (API-only)
> Created: 2026-12-07

## 1. Ticket Summary

- What to test: the role guard on `PUT /api/v1/projects/{id}/repository-settings`. A workspace `member` and a workspace `viewer` sending a valid, different repository URL get 403 and the stored URL stays as it was.
- Acceptance Criteria: BK-228 Scenario 5.3 ("403 and the value unchanged").
- Product source read: `app/api/v1/projects/[id]/repository-settings/route.ts` (PUT `requires: ['workspace:admin']`, then `assertCanAdministerRepository`), `lib/repository-settings/repository-settings.ts` (role in `owner|admin`, else `forbidden` with `details.reason = 'admin_required'`), `lib/api/principal.ts` (cookie principal carries every capability; bearer first when both are sent).

## 2. Architecture Decisions

| Decision | Value | Rationale |
|---|---|---|
| Component | **Extend** `ProjectsApi.ts` | The resource is a project sub-resource; the manifest has no repository-settings component and `ProjectsApi` owns `/projects`-family calls. A new component for one ATC and two helpers is not warranted |
| Fixture | `{ api }` | API-only, no browser |
| Auth channel | Cookie session only (`useIdentity(api, role, { withSession: true })` then `api.clearAuthToken()`) | A member or viewer cannot hold a `workspace:admin` PAT, so a PAT request is refused by the capability gate (`missing_capability`) before the role guard runs. A cookie principal holds every capability, so only the role guard can refuse it. Same cookie-only precedent as BK-557 (`ModulesApi`) |
| Guard attribution | ATC asserts `error.code = 'forbidden'` and `details.reason = 'admin_required'` | Without the reason, a 403 from the wrong guard would pass (lying test). Precedent for `details.reason`: `BugsApi` |
| Value-unchanged check | Inside the ATC (GET after the refused PUT, same session) | KATA Rule 7: a GET confirming an action's effect sits inside that action's ATC. Member and viewer can both read the setting (`requires: ['atc:read']`, any active role) |
| Parameterization | One ATC, `for` loop over `['member', 'viewer']` in the test file | EP: same precondition, action and outcome for both roles (TC Identity Rule) |
| Types | See §5 Open point 1 | `api/schemas/` is outside this worker's file ownership |
| Steps module | None | No chain reused 3+ times |

### API Details

| Aspect | Value |
|---|---|
| Endpoints | `PUT /api/v1/projects/{id}/repository-settings` (action), `GET /api/v1/projects/{id}/repository-settings` (precondition read and post-check) |
| Request | `{ repository_url: string \| null }` |
| Response | `{ repository_settings: { repository_url: string \| null, updated_at: string \| null } }`; errors use `ErrorEnvelope` |
| Return pattern | Tuple `[APIResponse, TBody]` / `[APIResponse, TBody, TPayload]` |

## 3. ATC Registry

### Reused

| Item | Where | Use |
|---|---|---|
| `useIdentity`, `isIdentityProvisioned` | `@utils/auth` | Role switch, skip guard for optional roles |
| `clearAuthToken()` | `ApiFixture` | Cookie-only channel |
| `QA_WORKSPACE_ID` reserved fixture block | `@data/constants` | Home of the new project id constant (§5 Open point 2) |
| `data.createTestId` | `TestContext` | Unique `new_url` per run |

### New

| Kind | Component | Method | Description |
|---|---|---|---|
| Helper `@step` | `ProjectsApi` | `getRepositorySettings(projectId)` | GET the stored setting, no assertions |
| Helper `@step` | `ProjectsApi` | `saveRepositorySettings(projectId, body)` | PUT the setting, no assertions (precondition write as owner) |
| ATC `@atc('BK-2313')` | `ProjectsApi` | `rejectRepositoryUrlSaveForNonAdmin({ projectId, currentUrl, newUrl })` | PUT `newUrl` → 403 `forbidden` / `admin_required`; GET → 200, `repository_url === currentUrl` |

Manifest check: no `BK-2313` ATC id and no repository-settings method exists in `kata-manifest.json`.

## 4. Test Data

| Variable | Pattern | Value / source |
|---|---|---|
| `project_id` | **Discover** | Reserved QA workspace project `BK228-QA-0001` (`0321ce0a-21f4-4f54-ac26-cdb7c6eac606`), already used by BK-228 manual testing |
| `current_url` | **Modify (idempotent)** | `https://github.com/acme/web-store` (the BK-228 AC data and the value stored today). The owner re-saves it at the start of every test so the precondition never depends on a previous run |
| `new_url` | **Generate** | `https://github.com/acme/<createTestId>`: valid, different, so a silent save would be visible |
| Actors | **Discover** | Cached `owner` (precondition), `member` and `viewer` (action) identities of the QA workspace |

Why not a fresh project per run: the QA workspace is on the `community` plan, capped at 3 projects, and already holds 3 (`bunkai_enforce_project_limit`, verified in staging DB 2026-12-07). The API exposes no project delete, so generated projects could not be cleaned up either.

## 5. Open points for plan approval

1. **Types.** Repository-settings types do not exist in `@schemas/projects.types`. Recommended: append three aliases (`ProjectRepositorySettings`, `ProjectRepositorySettingsResponse`, `ProjectRepositorySettingsPutBody`) to `api/schemas/projects.types.ts`, append-only, as the facade rule requires. That file is outside this worker's ownership. Alternative if refused: hand-written local types at the top of `ProjectsApi.ts` (no `@openapi` import), which drift from the contract silently.
2. **Constant.** Add `QA_WORKSPACE_CI_PROJECT_ID` to the reserved-fixture block of `tests/data/constants.ts` (also outside the listed ownership). Alternative: a local `const` in the test file.

## 6. Risks

| Risk | Mitigation |
|---|---|
| A product regression lets the save through and leaves `new_url` on a shared project | The owner precondition re-saves `current_url` on every run, so the next run self-heals; a red run is reported as a product finding anyway |
| Cached owner/member/viewer session expired | `useIdentity` fails fast with an explicit message; re-run `api-setup` |
| Member or viewer loses its QA workspace membership | Role guard would answer `admin_required` anyway (no row), test still green but for the wrong reason. Accepted: membership is a reserved fixture documented in `constants.ts` |
| Owner precondition write touches the same row other BK-228 tests read | Same value written back; only `updated_at` moves |

## 7. File plan

| File | Change |
|---|---|
| `tests/components/api/ProjectsApi.ts` | Add 2 helpers + 1 ATC, new type imports |
| `tests/integration/projects/refuseRepositoryUrlSaveByNonAdmin.test.ts` | New test file |
| `api/schemas/projects.types.ts` | Append 3 type aliases (Open point 1) |
| `tests/data/constants.ts` | Append 1 constant (Open point 2) |
| `tests/components/ApiFixture.ts` | No change (`projects` already registered) |
| `kata-manifest.json` | Stale after the change; regenerated by the conductor at integration (regenerated here only if the commit hook refuses) |
