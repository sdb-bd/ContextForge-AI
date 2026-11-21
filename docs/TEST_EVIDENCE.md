# Phase 1 Test Evidence

## Jira-only boundary validation (2026-11-19)

| Command | Outcome |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm test` | Exit 0; 25 tests passed, 0 failed |
| `npm run build:frontend` | Exit 0; build passed; Vite reported existing Zod annotation, output-directory, and >500 kB chunk warnings (largest chunk 559.36 kB) |
| `npm run forge:validate` | Exit 0; Forge CLI reported “No issues found.” |
| `git diff --check` | Exit 0 |

Current dependency audit evidence:

- `npm audit --omit=dev`: exit 0; 0 vulnerabilities.
- Full `npm audit`: exit 1; 32 findings — 3 low, 19 moderate, 10 high, 0 critical.
- Findings are predominantly development/toolchain dependencies in the Forge CLI chain.
- Forced remediation and incompatible Forge CLI/API/Bridge downgrades were rejected.
- Existing overrides remain unchanged.
- The 32-finding development-toolchain risk is temporary and conditional and is not resolved.

## Unit coverage

- Default context search invokes Jira only and returns Jira artifacts
- Explicit Jira search still calls the Jira adapter with the query, tenant, and invoking account
- Explicit Confluence and Bitbucket source selections are rejected before connector invocation
- Mixed Jira/unsupported source arrays are rejected before any connector invocation
- Cross-tenant graph node rejection
- Graph dependency and impact traversal
- Evidence count
- Release readiness high fan-in
- Jira issue artifact/evidence/graph construction
- Missing context completeness
- Missing resolver authorization
- Malformed issue-key rejection
- Permission denial mapping
- Rate-limit mapping
- Malformed Jira payload rejection
- Jira issue-key mismatch
- Jira issue-ID mismatch
- Jira API 503/bad-gateway mapping
- Invalid resolver output protection
- Caller-controlled `siteUrl`, `cloudId`, and `accountId` payload fields are rejected
- Missing and whitespace-only tenant/account identities are rejected
- Evidence source URLs are derived only from validated Jira API `self` URLs
- Malicious schemes, host suffixes, userinfo, ports, and malformed Jira API URLs are rejected
- Jira issue ID and `self` URL path integrity is validated
- Malformed linked issue keys are rejected
- Evidence source URL hosts are restricted to HTTPS Atlassian hosts
- Cross-tenant relationship records are rejected
- Base `atlassian.net`/`jira.com` hosts and trailing-dot Atlassian hosts are rejected
- Graph node/edge limits and duplicate relationships are enforced
- Frontend loading, success, partial, forbidden, rate-limit, missing, and error state classification is tested
- Timeout, 5xx, network, permanent 4xx/429, and exhausted retry behavior is tested
- Identical and conflicting duplicate relationship IDs are tested
- Omitted evidence is normalized to unknown/unverified
- Caller evidence cannot claim confirmed Jira source provenance
- Trusted Jira evidence rejects non-Jira connectors and invalid source type/status/ID/URL combinations
- Shared provenance combinations reject confirmed unknown, derived, inferred, and local-fixture evidence
- Trusted Jira issue/link evidence and caller partial evidence are validated through shared contracts
- The 501st distinct relationship is rejected by graph edge limits
- Linked-issue evidence is verified as relationship evidence from the retrieved Jira issue, not as an independently fetched issue record

## Mock/data boundaries

The resolver and search unit tests use test doubles at connector boundaries to exercise authorization, validation, search dispatch, and error mapping. Production continues to use the real Jira connector; the test doubles are not production paths and do not claim real Jira connectivity.

No real Jira response, no real Jira permission denial, and no real Forge deployment evidence exists in this environment.

## Live Jira pre-flight evidence (2026-11-22)

Read-only environment checks:

| Check | Outcome |
|---|---|
| Git | `main` checked out at `64a6cf9b498d1aae3cea9e8bebb6139db13605c3`; working tree clean |
| Node.js | `v24.22.1` |
| npm | `11.19.1` |
| Forge CLI | `15.1.0` |
| Forge authentication | Authenticated CLI session; account identity was verified, but account credentials and account IDs are excluded from this report |
| Registered app | Manifest app ID confirmed: `ari:cloud:ecosystem::app/7d6e1b55-677a-4ccd-9d72-f63f5176995c` |
| Forge environments | Development, staging, and production environments exist |
| Forge deployments | Deployment list returned no recorded deployments |
| Forge installations | Installation list returned no recorded installations |
| Development manifest render | Resolved Jira issue panel, `backend/index.handler`, `src/frontend`, Node.js 22 runtime, and `read:jira-work` |
| Staging manifest render | Same manifest result |
| Production manifest render | Same manifest result |
| `npm run typecheck` | Exit 0 |
| `npm test` | Exit 0; 50 tests passed, 0 failed |
| `npm run build:frontend` | Exit 0 |
| `npm run forge:validate` | Exit 0; no issues found |

No deployment, installation, Jira API call, or Jira issue mutation was performed.
