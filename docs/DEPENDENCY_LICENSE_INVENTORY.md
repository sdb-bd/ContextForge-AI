# Dependency and License Inventory

## Direct runtime dependencies

| Package | Version | License | Use |
|---|---:|---|---|
| `@forge/api` | 8.6.1 | Atlassian license | Jira and Forge API access |
| `@forge/bridge` | 7.5.1 | Atlassian license | Custom UI bridge |
| `@forge/resolver` | 2.0.2 | Atlassian license | Forge resolver |
| `@xyflow/react` | 13.1.0 | MIT | Graph interface |
| `graphology` | 0.26.0 | MIT | Graph model and traversal |
| `react` | 18.3.1 | MIT | Frontend |
| `react-dom` | 18.3.1 | MIT | Frontend rendering |
| `zod` | 4.6.7 | MIT | Runtime validation |

## Direct development dependencies

| Package | Version | License | Use |
|---|---:|---|---|
| `@types/node` | 24.10.1 | MIT | Node types |
| `@types/react` | 18.3.27 | MIT | React types |
| `@types/react-dom` | 18.3.7 | MIT | React DOM types |
| `@vitejs/plugin-react` | 5.1.1 | MIT | Vite React build |
| `eslint` | 9.39.1 | MIT | Static linting |
| `tsx` | 4.23.16 | MIT | Test and TypeScript execution |
| `typescript` | 5.9.3 | Apache-2.0 | Type checking |
| `vite` | 7.3.8 | MIT | Frontend build |

## Forge CLI

Forge CLI is not declared as a project npm dependency. The authenticated global tool is currently `16.2.0`. It is required for Forge lint, deployment and installation commands but should not be confused with an application dependency.

## Audit evidence

- Full `npm audit`: 0 findings.
- Production `npm audit --omit=dev`: 0 findings.
- `npm ls --all`: exit 0.
- `npm outdated`: reports newer major/minor direct packages for review; no insecure local package remains.
- Package license notices should be preserved in distributed builds.
