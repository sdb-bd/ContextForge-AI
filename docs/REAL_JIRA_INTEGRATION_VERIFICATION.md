# Real Jira Integration Verification

## Status

**LIVE JIRA INTEGRATION VERIFIED — CLSD-1**

The deployed application is installed in the Jira demo site and returns live issue evidence for CLSD-1.

## App and site

- App ID: `ari:cloud:ecosystem::app/7d6e1b55-677a-4ccd-9d72-f63f5176995c`
- Site: `one-atlas-e7f2n.atlassian.net`
- Environment: development
- Deployed version: 2.16.0
- Scope: `read:jira-work`
- Test issue: CLSD-1, Jira ID 32200

## Verification categories

| Category | Status | Evidence |
|---|---|---|
| Unit tests | PASS | 61 tests |
| Mocked connector tests | PASS | Timeout, 5xx, 429, network, malformed payload, mismatch tests |
| Forge manifest lint | PASS | `npm run forge:validate` reported No issues found |
| Browser Jira REST | PASS | `/myself` and CLSD issues returned 200; nonexistent key returned 404 |
| Development deployment | PASS | 2.16.0 deployed successfully |
| Jira installation | PASS | Installed and up-to-date in development |
| Installed app UI | PASS | ContextForge panel rendered live issue evidence |
| Forge resolver Jira request | PASS | Live resolver generated confirmed CLSD-1 evidence |

## Live CLSD-1 result

- Summary: `question on sanctions for lmno`
- Status: `To Do`
- Jira artifact: `jira:CLSD-1`
- Context completeness: 67%
- Missing: due date, labels
- Release readiness: ready
- High-severity blockers: 0
- Dependencies: 0
- Impacted artifacts: 0
- Cycle detected: no
- Evidence: confirmed Jira issue evidence

## Provenance

The live response returned a Forge product-proxy `self` URL. The app:

- Validates the `api.atlassian.com/ex/jira/<cloud-id>/rest/api/.../issue/<id>` shape.
- Confirms the proxy cloud ID matches the trusted Forge tenant context.
- Derives the user-facing source link from the validated Forge site origin.
- Normalizes Jira's `-0500` timestamp format to RFC3339 UTC.
- Keeps confirmed evidence limited to the successful server-side Jira retrieval.

## Read-only test cases

- CLSD-1: live success
- CLSD-2: HTTP 200
- CLSD-3: HTTP 200
- NOPE-999999: HTTP 404
- No Jira issue mutations performed.
