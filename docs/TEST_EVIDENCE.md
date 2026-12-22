# Phase 1 Test Evidence

## Jira-only boundary validation (2026-11-19)

| Command | Outcome |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0 |
| `npm test` | Exit 0; 25 tests passed, 0 failed |
| `npm run build:frontend` | Exit 0; build passed; Vite reported existing Zod annotation, output-directory, and >500 kB chunk warnings (largest chunk 559.36 kB) |
| `npm run forge:validate` | Exit 0; Forge CLI reported “No issues found.” |
| `git diff --check` | Exit 0 |

Latest dependency audit and verification checkpoint (2026-12-20):

- `npm run typecheck`: exit 0.
- `npm test`: exit 0; 61 passed, 0 failed.
- `npm run build:frontend`: exit 0; Zod annotation, output-directory, and >500 kB chunk warnings remain.
- `npm run forge:validate`: exit 0; Forge CLI 16.2.0 reported "No issues found."
- `forge whoami`: authenticated account verified; account identity and email excluded from evidence.
- `npm audit --omit=dev`: exit 0; 0 findings.
- Full `npm audit`: exit 0; 0 findings.
- `npm ls --all`: exit 0.
- `npm outdated`: exit 1; Forge CLI 16.2.0 is current; other direct packages have newer releases.
- `npm audit fix --dry-run`: no additional changes proposed after compatible updates.
- `git diff --check`: exit 0.
- Local frontend runtime: `http://127.0.0.1:4173/` returned HTTP 200 and displayed ContextForge AI. Outside Atlassian, the page rendered the expected `Jira issue context could not be loaded` state. Browser verification showed no bridge console crash after deferred bridge loading.
- Live Jira demo site: `one-atlas-e7f2n.atlassian.net` provisioned and app deployed/installed in development.
- Live browser REST: `/myself`, CLSD-1, CLSD-2, and CLSD-3 returned 200; NOPE-999999 returned 404.
- Live installed app: ContextForge module and issue context rendered on CLSD-1.
- Live resolver: PASS after switching to current-user `api.asUser()`; CLSD-1 returned live partial evidence.
- Live CLSD-1 UI: 67% completeness; missing due date and labels; ready release status; 0 dependencies and impacted artifacts; confirmed Jira issue evidence.
- Desktop and mobile-width browser checks rendered without horizontal overflow in the browser client. Standalone browser output is not live Jira evidence.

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

Live Jira issue retrieval, real issue metadata, real deployment and installation are now verified for the demo site. Live permission-denial and issue-link edge cases remain separately unverified.

## Historical live Jira pre-flight evidence (2026-11-22)

Read-only environment checks:

| Check | Outcome |
|---|---|
| Git | `main` checked out at `64a6cf9b498d1aae3cea9e8bebb6139db13605c3`; working tree clean |
| Node.js | `v24.22.1` |
| npm | `11.19.1` |
| Forge CLI | `16.2.0` global |
| Forge authentication | Authenticated CLI session; account identity was verified, but account credentials and account IDs are excluded from this report |
| Registered app | Manifest app ID confirmed: `ari:cloud:ecosystem::app/7d6e1b55-677a-4ccd-9d72-f63f5176995c` |
| Forge environments | Development, staging, and production environments exist |
| Forge deployments | Deployment list returned no recorded deployments |
| Forge installations | Installation list returned no recorded installations |
| Development manifest render | Resolved Jira issue panel, `backend/index.handler`, `src/frontend`, Node.js 22 runtime, and `read:jira-work` |
| Staging manifest render | Same manifest result |
| Production manifest render | Same manifest result |
| `npm run typecheck` | Exit 0 |
| `npm test` | Exit 0; 61 tests passed, 0 failed |
| `npm run build:frontend` | Exit 0 |
| `npm run forge:validate` | Not verifiable after Forge CLI logged out; prior historical lint result was no issues |

Historical checkpoint: no deployment or live Jira evidence existed at that checkpoint.
