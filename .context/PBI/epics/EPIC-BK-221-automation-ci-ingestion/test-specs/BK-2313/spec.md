# BK-2313: member and viewer cannot save the repository URL

| Field | Value |
|-------|-------|
| **Priority** | High |
| **Scope** | Ticket-driven, one TC (BK-228 TC22, Scenario 5.3, flow F2 "Administer repository URL") |
| **Items** | 1 TC, one parameterized ATC (role: member, viewer) |
| **Dependencies** | None. The owner/admin positive path (BK-2312, TC21) is Deferred, not a prerequisite |
| **Requires** | Staging identities `owner`, `member`, `viewer` cached by `api-setup` (`STAGING_USER_*`, `STAGING_MEMBER_*`, `STAGING_VIEWER_*`), the reserved QA workspace project `BK228-QA-0001` |
| **Source** | Story BK-228, TC BK-2313 at Candidate with a signed ROI verdict (Jira comment 14150) |

## Summary

`PUT /api/v1/projects/{id}/repository-settings` is reserved to workspace owners and admins. A `member` or `viewer` of the workspace that owns the project must get 403 and the stored repository URL must not change. Same precondition, same action, same outcome for both roles, so the TC is one Scenario Outline and one parameterized ATC.

The route carries two independent 403 guards: the capability gate (`requires: ['workspace:admin']`) and the role guard (`assertCanAdministerRepository`, `details.reason = 'admin_required'`). Only the second one is the behaviour under test. A member or viewer cannot hold a `workspace:admin` PAT (issuance refuses it), so a PAT-authenticated request would be refused by the capability gate and prove nothing about roles. The ATC therefore authenticates by cookie session only, whose principal carries every capability, and asserts the `admin_required` reason so the 403 is attributable to the role guard.

## Test Cases

> Body lives in Jira. Synced copy: `../../stories/STORY-BK-228-ci-integration-see-ci-triggered-runs-linked-to-a-c/test-cases/TEST-BK-2313-*.md`.

| TMS ID | Title | Type | Priority |
|--------|-------|------|----------|
| BK-2313 | should refuse member and viewer saving the repository URL | Negative, parameterized (2 roles) | High |

## Out of scope

| TC | Reason |
|----|--------|
| BK-2312 (TC21, owner/admin save + normalization) | Deferred verdict, not a Candidate |
| BK-2317 (TC26, OpenAPI contract) | Sibling worker |
| Every other BK-228 TC | Not in this Work Package |

## Expected result

| Role | Response | Stored URL after |
|------|----------|------------------|
| member | 403 `forbidden`, `details.reason = 'admin_required'` | unchanged |
| viewer | 403 `forbidden`, `details.reason = 'admin_required'` | unchanged |
