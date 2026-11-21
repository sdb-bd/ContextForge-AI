# Repository Integration Matrix

| Area | Repository/library | Maintain status | Forge runtime | Native/module risk | Genuine requirement | Decision |
|---|---|---|---|---|---|---|
| Forge backend/API | `@forge/api`, `@forge/resolver` | Current npm release | Native Forge package | None known | Required | Adopt |
| Forge Custom UI | `@forge/bridge`, React | Current npm release | Browser Custom UI | Browser-only | Required | Adopt |
| Graph model | Graphology | Active on npm | Pure JS | None | Required for traversal | Adopt |
| Graph UI | React Flow | Active on npm | Browser bundle | Bundle size | Required for visualization | Adopt |
| Contract validation | Zod | Active on npm | Pure JS | None | Required | Adopt |
| AI orchestration | Vercel AI SDK | Active repository | Provider/network-dependent | Heavy | Native Rovo satisfies requirement | Reject |
| AI agent framework | Semantic Kernel | Active repository | Cross-language | Substantial | No specific gap | Reject |
| Hosted observability | Langfuse | Active repository | External service | Secrets/network | Premature | Reject |
| Telemetry SDK | OpenTelemetry JS | Active repository | Optional browser/backend | Config/exporter footprint | No export destination | Defer |
| Vector database extension | pgvector | Active project | External PostgreSQL | Infrastructure | No external database approved | Reject |
| Official Atlassian MCP | atlassian/atlassian-mcp-server | Evaluate live | Development integration | External MCP | Development reference | Not app runtime |

## Current implementation status

This matrix distinguishes evaluated repositories from active product integrations.

### Implemented and locally tested

1. Tenant-isolated Zod domain contracts.
2. Graphology-backed domain graph with relationship traversal.
3. Evidence and provenance summaries.
4. Jira issue retrieval and Jira search using invoking-user authorization.
5. Risk, dependency, impact, context-completeness, and release-readiness engines.
6. React Flow Custom UI rendering for the Jira issue panel.

### Externally verified

- None. Forge manifest lint is verified locally, but Jira installation and live Jira access have not been externally verified.

### Deferred or not implemented

- Confluence: no active connector or manifest scope.
- Bitbucket: preserved only as an out-of-`src/` historical connector sketch.
- Teamwork Graph: no active endpoint or scope.
- Rovo Agent: not implemented or registered.
- MCP: only an explicitly non-executable historical placeholder remains outside `src/`.
- Confluence, Bitbucket, Teamwork Graph, Rovo, and MCP are planned or deferred only; they must not be interpreted as completed product features.
