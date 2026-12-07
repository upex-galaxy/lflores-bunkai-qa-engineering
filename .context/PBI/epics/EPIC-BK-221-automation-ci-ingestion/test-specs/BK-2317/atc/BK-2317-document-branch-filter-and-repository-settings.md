# ATC BK-2317

| Field | Value |
|---|---|
| Component | `ContractApi` |
| Method | `verifyRunBranchFilterAndRepositorySettingsAreDocumented()` |
| Parameters | None |
| Returns | `[APIResponse, OpenApiDocument]` |
| Precondition | The environment serves `/api/openapi` |
| Action | GET the served document |
| Fixed assertions | 200; `branch` query parameter on the run report GET; repository settings path has GET and PUT |
