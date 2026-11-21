# Open-Source Inventory

## Repository audit

The repository began as a one-file MIT-licensed project: only `LICENSE` and an initial commit existed. No package manifest, lockfile, frontend, backend, Forge manifest, tests, or existing architecture were present, so this implementation begins as a greenfield Forge application rather than a migration.

## Adopted repositories and libraries

| Dependency | Version | License | Purpose | Source |
|---|---:|---|---|---|
| `@forge/api` | 8.5.0 | Package states Atlassian LICENSE.txt | Verified Atlassian API access and invoking-user connectors | https://developer.atlassian.com/platform/forge/ |
| `@forge/resolver` | 2.0.2 | Package states Atlassian LICENSE.txt | Backend resolver/action dispatch | https://developer.atlassian.com/platform/forge/custom-ui/ |
| `@forge/bridge` | 7.3.0 | Package states Atlassian LICENSE.txt | Custom UI to Forge resolver invocation | https://developer.atlassian.com/platform/forge/custom-ui/ |
| Zod | 4.6.7 | MIT | Active external payload, resolver, and domain validation | https://github.com/colinhacks/zod |
| Graphology | 0.26.0 | MIT | Pure-JavaScript graph storage and traversal | https://github.com/graphology/graphology |
| React Flow | 13.0.2 | MIT | Interactive context graph visualization | https://github.com/xyflow/xyflow |
| React | 18.3.1 | MIT | Forge Custom UI, aligned with Atlassian transitive peers | https://github.com/facebook/react |
| React DOM | 18.3.1 | MIT | React browser rendering | https://github.com/facebook/react |

Development tools include Vite 7.3.8 (MIT), TypeScript 5.9.3 (Apache-2.0), tsx 4.20.6 (MIT), ESLint 9.39.1 (MIT), and npm type packages. Exact transitive license review remains a package-audit step before release. This version matches both `package.json` and `package-lock.json`.

## Evaluated and rejected

| Candidate | Decision | Reason |
|---|---|---|
| Atlassian forge-inspired | Reference | Not added as an application dependency; official patterns inform resolver and Custom UI structure. Live page/repository verification was blocked by environment DNS during audit. |
| Atlassian remote MCP server | Not adopted in app | Development-time integration, not application runtime code. It must not be confused with the Forge Rovo MCP surface. |
| Atlassian Jira/Confluence/Bitbucket examples | Reference | Official API patterns informed connector implementations; no complete application was copied. |
| Vercel AI SDK | Rejected | Native Rovo/Forge handles assistant orchestration; adding a model/provider orchestration layer would duplicate responsibilities and add outbound-runtime risk. |
| Langfuse | Rejected | Hosted observability and credential/networking overhead exceed the competition baseline. |
| OpenTelemetry JS | Deferred | Useful later, but the Forge package/runtime footprint and export destination need a concrete tenant-safe deployment plan. |
| Semantic Kernel | Rejected | Cross-language agent framework not justified for a TypeScript/Forge-native app. |
| pgvector | Rejected | External database infrastructure is unnecessary for the baseline and conflicts with the no-extra-infrastructure goal. |

## Maintenance and compatibility notes

- Zod, Graphology, React Flow, and Forge packages were retrieved from npm during the audit.
- The latest Forge CLI currently requires Node.js `^22.23.4 || ^24.22.1 || >=26.12.1`; the environment was upgraded to Node 24.22.1 for validation.
- Live GitHub repository metadata and official Atlassian page fetches could not be verified from this environment due DNS/transport failures. This must be repeated before release.
