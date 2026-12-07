# Test Automation Plan: BK-2317

> Ticket: BK-2317 (Story BK-228). Type: integration. Created: 2026-12-07.

## Files

| File | Action |
|---|---|
| `tests/components/api/ContractApi.ts` | New component, one ATC `@atc('BK-2317')` |
| `tests/components/ApiFixture.ts` | Add only: `contract` registration, plus its `setAuthToken` / `clearAuthToken` lines |
| `tests/integration/contract/documentRunBranchFilterAndRepositorySettings.test.ts` | New test file |

## Decisions

| Decision | Value | Rationale |
|---|---|---|
| Component | New `ContractApi` | No component in `kata-manifest.json` owns the served document |
| Fixture | `{ api }` | No browser |
| Document URL | `/api/openapi` resolved against the origin of `config.apiUrl` | Source route behind the docs UI (`app/api/docs/page.tsx`, `app/api/openapi/route.ts`) |
| HTTP call | `this.request.get` inside the component | `apiGET` only prefixes `/api/v1`, and would attach the whole document to Allure |
| Auth | None | The document is public |
| Types | Minimal local type in the component | `api/schemas/` is outside this brief |

## Assertions

1. Response status is 200.
2. `paths['/api/v1/projects/{id}/runs/report'].get.parameters` contains `{ name: 'branch', in: 'query' }`.
3. `paths['/api/v1/projects/{id}/repository-settings']` has `get` and `put`.

Expected values are literals from the TC, never derived from the document.

## Verification

1. `TEST_ENV=staging bun run test tests/integration/contract/`
2. Lying-test check: point the settings path at a route that does not exist, see the ATC fail, revert. Same for the `branch` parameter name.
3. `bun run types:check`, `bun run lint:check`.

## Risks

| Risk | Note |
|---|---|
| Static document | The route is prerendered and cached 5 minutes: it reflects the last build, not live route code |
| Documented is not working | This TC checks documentation only; a documented route that 404s still passes |
| `kata-manifest.json` goes stale | Conductor regenerates at integration; regenerated here only if the commit hook refuses |
| `ApiFixture.ts` merge | Sibling may register a component too; add-only lines |
