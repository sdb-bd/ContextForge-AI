# Phase 1 Test Evidence

## Jira-only boundary validation (2026-11-19)

| Command | Outcome |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm test` | Exit 0; 16 tests passed, 0 failed |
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

## Mock/data boundaries

The resolver and search unit tests use test doubles at connector boundaries to exercise authorization, validation, search dispatch, and error mapping. Production continues to use the real Jira connector; the test doubles are not production paths and do not claim real Jira connectivity.

No real Jira response, no real Jira permission denial, and no real Forge deployment evidence exists in this environment.
