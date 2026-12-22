# ContextForge AI — Security Audit

## Latest audit checkpoint

Date: 2026-12-20

- Full `npm audit`: 0 vulnerabilities.
- Production `npm audit --omit=dev`: 0 vulnerabilities.
- `npm ls --all`: exit 0.
- Forge CLI 16.2.0: authenticated and validated.
- Forge lint: `No issues found`.
- App ID and manifest scope remain unchanged.

## Dependency remediation

The project previously contained `@forge/cli@15.1.0` and later `@forge/cli@16.2.0` as a local dev dependency. Its shrinkwrapped transitive tree produced 20 findings, including:

- 1 critical `cross-spawn@7.0.6`
- 5 high findings associated with SockJS, webpack-dev-server, and websocket-driver
- 13 moderate findings
- 1 low `diff` finding

The CLI was not required by application runtime and the project scripts can use the official globally installed Forge CLI. It was removed from `package.json` and `package-lock.json`. This is a supported, reproducible-enough local tooling boundary when Node and Forge CLI prerequisites are documented. It eliminates the project lockfile's vendor shrinkwrapped dependency tree and changes the full audit from 20 findings to 0.

The global CLI environment is outside npm's project lockfile and is not claimed as a locked project dependency. Operators should keep it at the latest compatible release and re-run Forge lint.

## Source security review

No confirmed SQL, command execution, unsafe HTML rendering, hardcoded credential, or direct SSRF sink was found in the active source tree.

### Authorization

- Resolver operations require trusted Forge tenant `cloudId`.
- Issue intelligence and generic operations require the invoking Forge account context.
- Frontend payloads do not accept caller-controlled tenant or account identities.
- Jira retrieval uses `api.asUser(accountId)`.

### Tenant isolation

- Graph nodes and relationships reject foreign tenant IDs.
- Relationship endpoints must exist in the graph.
- Artifact and relationship identities are validated before use.
- Caller-supplied graph data is not represented as server-owned Jira evidence.

### Evidence provenance

- `jira_issue` and `jira_link` evidence are confirmed only through server-side Jira response construction.
- Unknown, derived, inferred, missing, partial, and local-fixture evidence cannot be promoted to confirmed Jira evidence.
- Caller evidence is structurally constrained and cannot manufacture trusted provenance.
- Linked-issue evidence represents a relationship observed in the retrieved issue, not an independently fetched issue record.

### URL security

- Jira issue source URLs require HTTPS Atlassian hosts.
- Malformed URLs, credentials, ports, query strings, fragments, base hosts, trailing-dot hosts, and foreign suffixes are rejected.
- Issue ID and Jira `self` URL paths are bound.

### Frontend

- No `dangerouslySetInnerHTML`, `innerHTML`, or dynamic HTML rendering is used.
- Standalone browser use now renders a clear Forge-context limitation instead of crashing or presenting fake data.
- Status feedback is rendered with an ARIA live status region.
- Source links use `rel="noreferrer"`.

## Known residual risks

- Live Jira permission and tenant behavior remain unverified until deployment and installation.
- Graph state is in-memory and is not a persistent cross-request store.
- Generic caller-supplied graph analysis is not server-owned graph retrieval.
- Remote Jira timeout cancellation cannot be claimed beyond the Forge API's supported `AbortSignal` boundary.
- External hosting, live permissions, and judge-site behavior require owner-authorized verification.
