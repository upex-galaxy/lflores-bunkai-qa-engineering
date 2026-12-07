# Spec: BK-2317

> Ticket-driven. Story BK-228. Flow F3, public API contract. Type: integration (API only).
> Verdict: Candidate, signed (Jira comment 14151). Prior bug: BK-2327 (Closed).

## Behaviour under test

The OpenAPI document served by the environment under test documents the `branch` filter of the project runs report and the repository settings route.

```gherkin
Scenario: should document the branch filter and the repository settings route in the OpenAPI spec
  Given the OpenAPI document served by the environment under test
  When the branch parameter of GET /api/v1/projects/{id}/runs/report is looked up
  And the path /api/v1/projects/{id}/repository-settings is looked up
  Then the branch query parameter is documented on the run report operation
  And the repository-settings path documents GET and PUT
```

## Test data

None. Read-only; nothing is created.

## Scope

| Item | In scope |
|---|---|
| BK-2317 | Yes, one ATC |
| Schemas, response codes, parameter types | No, the TC does not ask for them |
| Committed `api/openapi*` files | Never read |
