# Phase A - Repository Reality Audit

Audit date: 2026-11-18

This document records the repository snapshot at the start of Phase A, not the current manifest state. A subsequent owner update registered the app and configured its app ID; see the correction note at the end.

> **Historical document notice:** This file is a dated repository snapshot. Earlier findings describe the repository state at the time of the 2026-11-18 audit. Later implementation work and corrections supersede outdated statements about authentication, app registration, handler resolution, integration boundaries, test counts, and verification. Consult `docs/IMPLEMENTATION_TRACKER.md`, `docs/INTEGRATION_MATRIX.md`, and `docs/TEST_EVIDENCE.md` for the current status.

## 1. Repository state

- Git branch: `main`, tracking `origin/main`.
- Initial commit: `282a1c7`.
- Working tree contained only uncommitted audit/implementation files; no tracked source files existed before this work.
- The repository is a fresh scaffold, not an existing product requiring migration.
- No deployment configuration, CI workflow, environment files, or demo data exist.
- Forge authentication is unavailable: `npx forge whoami` reports that the CLI is not logged in.

## 2. File-by-file audit

| File | Verified state | Assessment |
|---|---|---|
| `LICENSE` | MIT | Existing project license. |
| `.gitignore` | Ignores `node_modules` and `dist` | Adequate baseline. |
| `README.md` | Architecture and run instructions | Contains stale React 19 statements and does not document judge installation or authenticated Forge validation. |
| `manifest.yml` | Jira issue panel, Confluence byline item, resolver resource, placeholder app ID | Not deployable as-is. The current `Confluence byline` module is present, but the app ID is a placeholder and Bitbucket/Rovo/Teamwork modules are not registered. |
| `package.json` | Forge, Zod, Graphology, React Flow, React 18, Vite, TypeScript | Type-safe baseline. React 18 is resolved, despite stale inventory text claiming React 19. |
| `package-lock.json` | npm lockfile v3, 1149 package entries | Reproducible dependency resolution. |
| `tsconfig.json` | Strict NodeNext configuration | TypeScript compile baseline passes. |
| `vite.config.ts` | React plugin and custom frontend root | Frontend build passes. Output warning is due to outDir outside project root. |
| `src/backend/index.ts` | Four resolver actions | Search and evidence actions perform some real tenant/user validation; risk and impact actions accept caller-supplied graph data rather than server-owned temporal state. |
| `src/backend/connectors/jira.ts` | Jira search and Zod response parsing | Real API code exists, but no Jira issue-by-key workflow, no integration test, and no verified endpoint behavior. |
| `src/backend/connectors/confluence.ts` | Confluence search and Zod response parsing | Real API code exists, but no evidence relation workflow or integration test. |
| `src/backend/connectors/bitbucket.ts` | Bitbucket repository search | Real API code exists, but no pull request, commit, or pipeline workflow. |
| `src/backend/connectors/teamwork.ts` | Explicitly throws unsupported integration error | Not a fake integration: correctly non-implemented. |
| `src/backend/connectors/types.ts` | Simple connector interface | Lacks lifecycle, pagination, rate-limit, and redaction metadata. |
| `deferred-integrations/mcp/index.ts` | Historical MCP placeholder moved outside active `src/` | NOT IMPLEMENTED and DEFERRED; not imported, registered, instantiated, or represented as a working MCP tool. |
| `src/domain/contracts.ts` | Zod artifact/evidence/relationship schemas | Good foundation, but no temporal validity, source query, permissions, or provenance chain. |
| `src/domain/contextGraph.ts` | Graphology mixed/multi graph | Runtime-only in-memory graph; no persistence, tenant store, or temporal edge model. |
| `src/domain/evidence.ts` | In-memory evidence list | No source retrieval timestamps, permission snapshots, hashes, or audit chain. |
| `src/domain/intelligence.ts` | Static fan-in/fan-out/risk heuristics | Not evidence-complete: simple thresholds are not engineering risk propagation or contradiction detection. |
| `src/frontend/src/main.tsx` | React Flow search UI | Calls searchContext and renders artifacts/nodes, but has no issue context, evidence inspector, impact view, or release readiness. |
| `src/frontend/src/styles.css` | Basic responsive application styling | Competition-ready visual polish is absent. |
| `tests/domain.test.ts` | Four domain unit tests | Passes tenant mismatch, graph traversal, evidence counting, and release fan-in cases. It does not test connectors or real APIs. |

## 3. Architecture diagram

```text
Jira Issue Panel / Confluence UI
             |
             v
    @forge/bridge -> searchContext resolver
             |
             v
      Tenant/user guard
             |
     +-------+-------+
     |       |       |
Jira API Confluence  Bitbucket
     |       |       |
     +-------+-------+
             |
      Zod artifacts
             |
    In-memory ContextGraph
             |
      Evidence / Risk helpers
             |
      React Flow UI

Not yet implemented:
  Tenant-persistent temporal graph
  Server-built Jira issue intelligence workflow
  Provenance/permission snapshots
  Rovo action / Rovo MCP registration
  Teamwork Graph read queries
  Contradiction / release readiness orchestration
```

## 4. Verified feature matrix

| Feature | Verified implementation | Runtime verification |
|---|---|---|
| Forge issue panel manifest | Yes, source present | Not deployed or linted with credentials |
| Invoking-user Jira search | Code present | Not API integration tested |
| Invoking-user Confluence search | Code present | Not API integration tested |
| Invoking-user Bitbucket repository search | Code present | Not API integration tested |
| Tenant graph isolation | Unit tested | Passes local test |
| Zod external validation | Code present | Partial unit coverage |
| Graph traversal | Unit tested | Passes local test |
| Evidence summary | Unit tested | Passes local test |
| Static risk/readiness heuristic | Unit tested | Passes local test |
| React Flow explorer | Built successfully | Browser/Judge environment not tested |
| Rovo Agent | Not registered | No |
| Forge Rovo MCP tools | Not registered/executable | No |
| Teamwork Graph | Explicit unsupported stub | No |
| Confluence and Bitbucket UI | Manifest/UI portions incomplete | No |
| Persistent history or temporal graph | No | No |
| Real Atlassian integration | No | Blocked by login/site credentials |

## 5. Security audit

Strengths:

- Tenant mismatch checks for graph operations.
- Invoking-user API calls with `api.asUser(accountId)`.
- Zod validates external connector payloads and resolver inputs.
- Input limits on the primary search query.
- Connector failures avoid returning source content.
- Teamwork Graph does not pretend to retrieve data.

Gaps:

- Placeholder app ID must be replaced by a registered app ID.
- The manifest declares `read:jira-work:jira` in addition to `read:jira-work`; scope necessity must be validated rather than assumed.
- Confluence scope `read:confluence-content.all` and Jira scope combinations need REST-operation verification.
- The Bitbucket connector currently has no manifest scope declaration or verified Forge scope.
- Risk and impact resolver payloads allow caller-supplied artifacts/relationships; server retrieval and relationship discovery must own these inputs.
- No authorization check confirms that an artifact belongs to the invoking user's permitted Jira project, Confluence space, or Bitbucket repository.
- No audit event model records queries, source, timestamp, scope, and denial reasons.
- No prompt-injection defense for retrieved text or structured instructions.
- No content redaction, sensitive-field allowlist, source retention policy, or evidence hash.
- No persistent tenant storage boundaries or encryption-specific controls beyond Forge platform isolation.
- MCP placeholder implementation must not be published as a working tool.

## 6. Dependency and license risk

Verified direct dependency versions:

- `@forge/api` 8.5.0
- `@forge/resolver` 2.0.2
- `@forge/bridge` 7.3.0
- `@forge/cli` 15.1.0
- Zod 4.6.7
- Graphology 0.26.0
- React Flow 13.0.2
- React 18.3.1
- React DOM 18.3.1

License findings:

- Zod, Graphology, React, React DOM, React Flow, Vite, tsx, ESLint: MIT.
- TypeScript: Apache-2.0.
- Forge packages: package-specific Atlassian `LICENSE.txt` terms.
- Existing repository: MIT.

Dependency risk:

- Current `npm audit --omit=dev` reports 0 vulnerabilities.
- Current full `npm audit` reports 32 findings: 3 low, 19 moderate, 10 high, and 0 critical.
- Findings are predominantly in the development/Forge CLI toolchain.
- Forced remediation and incompatible Forge CLI/API/Bridge downgrades were rejected.
- This development-toolchain risk is temporary and conditional, is NOT resolved, and requires re-audit after compatible toolchain updates.
- React 18 is a compatibility choice based on Atlassian transitive peer dependencies, not a reason to add React 19.
- Live transitive license and vulnerability review requires a clean authenticated and reproducible release environment.

## 7. Official integration feasibility

Verified current documentation:

- Jira issue panels require `jira:issuePanel`, a resource or native render mode, and a resolver or Forge remote endpoint.
- Rovo agent and MCP modules are separate: `rovo:agent` invokes actions; `rovo:mcp` exposes action keys as tools.
- Rovo actions require explicit hosted function or remote endpoint, action verb, description, and typed inputs.
- Rovo MCP is Preview and currently allows at most one module and at most 50 actions.
- Teamwork Graph is Preview. New apps must use curated or persisted Cypher queries; raw Cypher is unavailable to new apps.
- Teamwork Graph scopes are read-only and per object type, for example `read:graph:issue:jira` and `read:graph:user:atlassian`.
- Teamwork Graph scope access is restricted by both manifest scope requests and site-admin grants.
- Forge runtime currently supports `nodejs24.x`, `nodejs22.x`, and `nodejs20.x`.
- Jira permissions supplement OAuth scopes: a user can still be denied by Jira project permissions.

Blocked verification:

- No registered Forge app ID.
- No Forge login, Atlassian API token, or test site.
- No Bitbucket Forge scope list verified against the exact REST operations.
- No Teamwork Graph curated/persisted query names or installation scope.
- No Rovo preview enrollment or app registration evidence.
- No real Jira, Confluence, or Bitbucket API response evidence.

## 8. Prior claim correction

The following earlier claims are not verified:

- "Jira, Confluence, and Bitbucket retrieval" is only code-level for the first two and repository-only for Bitbucket.
- "Tenant-aware" is partially implemented by explicit tenant checks, but no persistent or server-isolated graph exists.
- "Rovo/MCP" is a local placeholder, not an installed/exposed integration.
- "Teamwork Graph" is an explicit unsupported stub.
- "Competition-ready" and "judge-installable" are not true.
- React 19 inventory entries are stale; the package resolves React 18.3.1.
- Static fan-in/fan-out heuristics must not be described as complete change-impact or release-readiness analysis.

## 9. Acceptance criteria for the next phases

Phase B can start only when:

1. The placeholder app ID is replaced with a registered app ID.
2. Forge login or environment credentials are available.
3. Manifest lint succeeds locally.
4. One Jira issue panel is deployable to an authorized test site.
5. One invoking-user Jira issue-by-key read action is live-tested.

For the complete Jira issue workflow:

- Panel receives real issue context.
- Issue-by-key retrieval is permission-aware.
- Context extraction is Zod-validated.
- Issue summary, evidence links, missing context, and confidence are displayed.
- Unit/integration tests cover success, denied access, malformed payload, and tenant mismatch.

## 10. Prioritized implementation backlog

P0:

1. Obtain Forge authentication and a registered test app.
2. Replace placeholder app ID and validate manifest.
3. Implement a real issue-by-key Jira connector and remove generic search as the primary issue workflow.
4. Add server-owned issue context retrieval for panel context.
5. Add evidence provenance, permission snapshot, source timestamp, and context completeness.
6. Add denied-access and malformed-data integration tests.

P1:

7. Implement temporal nodes/edges and server-owned relationship discovery.
8. Add contradiction detection and risk propagation.
9. Build evidence inspector and explainable release-readiness output.
10. Add Confluence and Bitbucket issue-specific links only after scope verification.
11. Research and register verified Rovo action modules.
12. Expose only tested actions through Rovo MCP Preview.

P2:

13. Implement a verified Teamwork Graph curated/persisted read query.
14. Add visual evidence confidence and graph filtering.
15. Add benchmark/evaluation datasets.
16. Address vulnerability findings without incompatible Forge downgrades.
17. Add CI, deployment documentation, judge installation steps, and demo evidence.

## 11. Phase A verification commands

Actual commands and outcomes:

- `npm run typecheck`: passed.
- `npm test`: 4 passed, 0 failed.
- `npm run build:frontend`: passed; bundle build emitted a 463.93 KB JavaScript bundle and an outDir warning.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Full `npm audit`: 32 findings; 3 low, 19 moderate, 10 high, 0 critical.
- `npx forge whoami`: not logged in.
- `npm run forge:validate`: not executable without authenticated Forge CLI session.
- Real Atlassian integration tests: not run.

## 12. Current-state correction (2026-11-19)

- `manifest.yml` now contains the registered Forge app ID; the placeholder-app finding above is historical.
- The Forge function handler was corrected to `backend/index.handler`, relative to the app's `src/` directory.
- Confluence was removed from the Phase 1 manifest and active resolver workflow. The active Confluence REST connector file was removed from `src/`; no Confluence scope was added.
- Forge CLI authentication is now available. No Jira test site was used, and deployment was not attempted; no live Jira integration claim is made.
