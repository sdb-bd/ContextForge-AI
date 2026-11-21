# Phase 1 Security Audit

## Controls implemented

- Independent security review verified that caller payload identity fields are excluded from the Jira issue resolver input.
- Jira API `id`, `key`, linked issue keys, and `self` URL paths are Zod-validated.
- Jira `self` URL origins are used for evidence links, and resolver `context.siteUrl` is matched when provided.
- Evidence source URLs are restricted to HTTPS Atlassian hosts.
- Cross-tenant relationship records are rejected in release-risk processing.
- Jira request support uses `AbortSignal` through Forge `RequestInit`; timeout abort is bounded but remote cancellation/completion cannot be guaranteed.
- Retries are limited to bounded network, timeout, and 5xx cases; 429 and permanent 4xx responses are not retried.
- Duplicate edge IDs require identical source, target, tenant, kind, weight, and evidence.
- Unknown or omitted evidence provenance is unverified/unknown and cannot be upgraded to confirmed in frontend classification.
- `TrustedJiraEvidenceSchema` requires `connector: jira`, `jira_issue`/`jira_link` source type, confirmed status, non-empty source issue ID, and a valid trusted Atlassian HTTPS source URL.
- Shared provenance policy: `jira_issue`/`jira_link` may be confirmed only with server-generated, validated source identity and URL; `derived`, `inferred`, and `local_fixture` cannot be confirmed; `unknown` always uses unverified.
- Caller-supplied evidence cannot claim `jira_issue` or `jira_link` confirmed provenance.

- Confirmed pre-deployment remediation: Jira evidence URLs no longer use browser or caller-supplied `siteUrl`.
- Jira issue payloads must contain a validated HTTPS Atlassian `self` URL before evidence and browse URLs are constructed.
- Resolver input is strict and rejects caller-supplied `siteUrl`, `cloudId`, or `accountId` fields.
- Resolver `cloudId` and `accountId` come from Forge resolver context; account identity is prioritized by the Forge resolver runtime.

- Invoking-user Jira access through `api.asUser(accountId)`.
- Tenant identity from Forge `context.cloudId`.
- No Jira mutations.
- Read-only issue retrieval.
- Zod validation for Jira issue, resolver input, and frontend response payloads.
- Jira issue-key allowlist.
- Atlassian HTTPS site URL allowlist.
- Jira 401/403, 404, 429, malformed payload, and 5xx handling.
- Tenant mismatch rejection in the graph.
- Evidence records include source URL, retrieval time, connector, and hashed invoking actor.
- Evidence provenance hashes the invoking account ID with SHA-256; raw account ID is not returned.
- Retrieved Jira key and optional Forge issue ID must match returned Jira data.
- Risk findings are linked to evidence artifact IDs.
- Frontend has forbidden and not-found states rather than fabricated data.
- Phase 1 manifest declares only `read:jira-work`.
- Phase 1 source validation accepts only Jira. The active search resolver imports and instantiates only `JiraConnector`; the full request is validated before any connector call.
- Confluence and Bitbucket source selections are rejected before connector invocation. No corresponding scopes or API calls are enabled in the active Phase 1 resolver.
- The Bitbucket connector source, retained for possible future review, is outside `src/` and cannot be reached through the active Forge handler.
- Jira search remains permission-aware through `api.asUser(accountId)` and the existing least-privilege Jira scope.
- Forge function handler uses the `src`-relative manifest path `backend/index.handler`.

## Remaining risks

- The registered Forge app ID is configured in the manifest; deployment remains unverified.
- Real Jira API permissions are not integration-tested.
- `view.getContext()` values are not authorization evidence; server resolver context remains authoritative for tenant/user.
- Browser-supplied `siteUrl` is no longer accepted as a resolver tenant or evidence identity. Evidence uses Jira API `self` and validated Atlassian hosts.
- Graph state is in-memory; cross-request persistence and audit storage are not implemented.
- Evidence account IDs are internal identifiers and must not be copied into public UI without display policy.
- Prompt-injection handling and data allowlisting remain required for later Rovo workflows.
- Live resolver `context.siteUrl` and install-context behavior were not available for live verification; source URLs are instead derived from validated Jira API `self` payload data, which is not caller-controlled browser state.
- The generic `analyzeImpact` and `assessReleaseRisk` resolvers accept caller-supplied graph artifacts/relationships. They enforce context `cloudId` and tenant mismatch rejection, but these generic endpoints do not yet retrieve server-owned graph state. Use only after deployment verification or further server-side authorization hardening.
- Full dependency toolchain audit reports 32 findings; production dependencies audit to zero.

## Security acceptance

The local implementation passes authorization-context, tenant, input, resolver, graph, and Jira-only search-boundary unit checks. Real permission denial and tenant enforcement still require an authorized Jira site.

## Full development dependency inventory

Current evidence from `npm audit --json`:

- Full audit: 32 findings — 3 low, 19 moderate, 10 high, 0 critical.
- Production-only audit (`npm audit --omit=dev`): 0 vulnerabilities.
- The findings are predominantly nested under development dependencies in the Forge CLI/toolchain, including CLI, manifest, bundler, lint, tunnel, dev server, and their transitive packages.
- Forced remediation and incompatible downgrades of `@forge/cli`, `@forge/api`, or `@forge/bridge` were rejected.
- Existing package overrides remain unchanged.
- This risk is **NOT resolved** and is accepted temporarily and conditionally.
- Re-audit is required after every compatible Forge toolchain update and before release.

The following inventory is retained for traceability. It is not a claim that every upstream finding has a compatible patch or that the development toolchain is vulnerability-free:

| Package | Severity | Dependency path | Installed | Affected range | Patched/fix | Compatibility decision |
|---|---|---|---|---|---|---|
| `@forge/api` | Moderate | Direct; `@forge/manifest` | 8.5.0 | 6.1.1-next ranges | npm suggests 6.1.1 | Breaking downgrade rejected |
| `@forge/bridge` | Moderate | Direct; `@forge/manifest` | 7.3.0 | 5.5/5.6 ranges | npm suggests 5.5.0 | Breaking downgrade rejected |
| `@forge/bundler` | Moderate | Transitive of Forge CLI 15.1.0 | 7.3.2 | >=4.12.2-next | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `@forge/cli` | Moderate | Direct dev dependency | 15.1.0 | <=experimental or >=6.19-next | CLI 10.13.6 | Breaking downgrade rejected |
| `@forge/cli-shared` | Moderate | Transitive of Forge CLI | 9.10.0 | >=3.19.1-next | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `@forge/lint` | Moderate | Transitive of Forge CLI | 6.4.0 | >=6.19-next | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `@forge/manifest` | Moderate | Direct/transitive | 13.9.0 | >=4.20.2-next | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `@forge/tunnel` | Moderate | Transitive of Forge CLI | 7.4.0 | >=4.12.2-next | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `ajv` | Moderate | Forge CLI `ajv-keywords`/`babel-loader` | 6.12.6 | <6.14.0 | 6.14.0+ | Compatible patch available; deferred behind Forge CLI package ownership |
| `archiver` | Moderate | Transitive of Forge CLI | 8.0.0 | >=8.0.0 | CLI 10.13.6 | Breaking CLI downgrade rejected |
| `brace-expansion` | High | `recursive-readdir` | 1.1.12 | <=1.1.20 | 1.1.21+ | Nested Forge CLI package; no forced CLI downgrade |
| `compression` | High | Forge CLI dev server | 1.8.1 | <1.8.2 | 1.8.2 | Compatible patch available upstream |
| `diff` | Low | Forge CLI/bundler | 5.x/8.x range | 6.0.0-8.0.2 | 8.0.3 | CLI package ownership; forced fix would downgrade CLI |
| `external-editor` | Low | Forge CLI `inquirer` | 3.1.0 | >=1.1.1 | Latest patch | Transitive; no direct runtime exposure |
| `fast-uri` | Moderate | Forge CLI AJV stack | 3.1.8 | 3.0.0-3.1.8 | 3.1.9+ | Compatible patch available upstream |
| `fdir` | High | Vite/tinyglobby | 6.5.0 | >=5.2.1 | npm incorrectly suggests Vite 6 | Preserve Vite 7.3.8; patch compatibility unresolved |
| `follow-redirects` | Moderate | Forge CLI tunnel | 1.15.9 | <=1.15.11 | 1.15.12+ | Compatible patch available upstream |
| `glob` | Moderate | Forge CLI and manifest | 13.0.6 nested | 9.0.0-14.0.1 | 14.0.6 or CLI 10.13.6 | Direct production override applied; nested Forge CLI remains |
| `http-proxy-middleware` | Moderate | Forge CLI tunnel | 2.0.9 | 0.16.0-2.0.9 | 2.0.10+ | Compatible patch available upstream |
| `inquirer` | Low | Forge CLI | 8.2.6 | 3.0.0-8.2.6 or 9.0.0-9.3.7 | Patched dependency chain | Transitive; no direct runtime exposure |
| `launch-editor` | High | Forge CLI/Vite dev tooling | 2.10.0 | <=2.14.1 | 2.14.2+ | Nested Forge CLI package; compatible patch available upstream |
| `lodash` | High | Forge CLI and Atlassian packages | 4.17.21 | 4.0.0-4.17.23 | 4.17.24+/4.18.1 | Compatible 4.x patch available; nested package ownership |
| `minimatch` | High | Forge CLI glob/readdir | 10.2.4/3.1.2 | <=3.1.3 or 7.0-11.0 | 11.0.9+ | Direct production override applied; nested Forge CLI remains |
| `picomatch` | High | Vite/tinyglobby and Forge CLI | 4.0.7/2.3.1 | <4.0.8 | 4.0.8+ | Preserve Vite 7.3.8; nested major compatibility unresolved |
| `qs` | Moderate | Forge CLI tunnel | 6.16.0 | 6.7.0-6.16.0 | 6.16.1+ | Compatible patch available upstream |
| `readdir-glob` | Moderate | Forge CLI archiver | 3.0.0 | 2.0.0-3.0.0 | CLI 10.13.6 | CLI package ownership; no forced downgrade |
| `sockjs` | Moderate | webpack-dev-server | 0.3.24 | >=0.3.17 | Patched uuid chain | Upgrade requires dev-server package chain |
| `tar-fs` | High | keytar/prebuild stack | 2.1.3 | 2.0.0-2.1.3 | 2.1.4+ | Compatible patch available upstream |
| `tinyglobby` | High | Vite | 0.2.17 | Advisory via fdir/picomatch | Vite 7.3.8 compatibility | Direct Vite updated to 7.3.8 |
| `tmp` | High | Forge CLI external-editor | 0.0.33/0.2.7 | <=0.2.5 | 0.2.6+ | Nested Forge CLI package ownership; `0.0.33` remains |
| `uuid` | Moderate | SockJS | 8.3.2 | <11.1.1 | 11.1.1+ | Atlassian direct package already 11.1.1; nested SockJS remains |
| `vite` | High | Direct dev dependency | 7.3.8 | advisory ranges <=7.3.6 | 7.3.8 | Updated without major change |
| `webpack-dev-middleware` | High | Forge CLI | 7.4.2 | <7.4.5 | 7.4.5+ | Compatible dev-tool patch available upstream |
| `webpack-dev-server` | Moderate | Forge CLI tunnel | 5.2.5 | <=5.2.7 | 5.2.8+ | Compatible patch available upstream |
| `ws` | High | webpack analyzer/dev-server | 7.5.10/8.18.3 | 7.5.10 or 8.0-8.20.1 | 7.5.11+/8.21+ | Compatible patch available upstream |

## Development toolchain risk acceptance

Status: **TEMPORARY AND CONDITIONAL — NOT RESOLVED**

The full audit's 32 findings are predominantly confined to development dependencies in the Forge CLI/toolchain. The production dependency audit currently reports 0 vulnerabilities. This is not evidence that the development toolchain is vulnerability-free.

### IMPLEMENTED

- Production and development dependency sets are separated.
- Existing package pins and lockfiles are preserved.
- Existing npm overrides remain unchanged.
- Forced `npm audit fix --force` remediation was not used.
- Incompatible Forge CLI/API/Bridge downgrades were rejected.
- Forge lint and project validation remain part of the repository workflow.

### RECOMMENDED

- Do not expose Forge CLI development servers or tunnels to untrusted networks.
- Use least-privilege local and CI environments.
- Do not place credentials or private files in temporary tooling directories.
- Use pinned dependencies and reviewed lockfiles.
- Re-audit before any Forge toolchain upgrade.
- Avoid blind `npm audit fix --force`.
- Prefer ephemeral CI environments for Forge CLI, build, lint, and test operations.
- Re-run both production and full audits after compatible toolchain updates.

This risk acceptance is conditional on the mitigation measures above and must be reconsidered after a compatible Forge toolchain update. The unresolved risk remains accepted, not remediated.
