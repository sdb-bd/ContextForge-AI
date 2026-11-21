# Integration Matrix

| Integration | Manifest | Scope | Runtime behavior | Implemented | Locally tested | Externally verified | Current status |
|---|---|---|---|---|---|---|---|
| Jira issue panel | `jira:issuePanel` | `read:jira-work` | Custom UI receives Jira issue context and invokes the issue-intelligence resolver | Yes | Manifest lint and unit/build evidence | No | Active Phase 1; deployment/install blocked |
| Jira issue retrieval | Forge `api.asUser(accountId)` | `read:jira-work` | GET `/rest/api/3/issue/{issueKey}` | Yes | Connector/service tests | No | Active implementation; real-site verification blocked |
| Jira search | Forge `api.asUser(accountId)` | `read:jira-work` | Jira JQL search; resolver accepts Jira only and defaults to Jira | Yes | Search-boundary unit tests | No | Active implementation; live Jira verification blocked |
| Confluence | Not declared | None | No active connector or resolver path | No | Source-boundary tests reject it | No | Deferred |
| Bitbucket | Not declared | None | Preserved connector is under `deferred-integrations/`, outside active `src/`; no resolver import or call | No | Source-boundary tests reject it | No | Deferred |
| Teamwork Graph | Not declared | None | No active endpoint, scope, or invocation | No | No | No | Deferred |
| Rovo Agent | Not declared | None | No active resolver or agent registration | No | No | No | Deferred |
| Rovo MCP | Not declared | None | Historical placeholder remains outside `src/`; it is not imported or executable | No | No | No | Not implemented; deferred |

## Jira issue workflow

1. `view.getContext()` obtains issue context and site URL.
2. Frontend validates issue key, optional issue ID, and HTTPS Atlassian site URL.
3. Resolver validates tenant and invoking account context.
4. `JiraConnector.getIssue()` uses `api.asUser(accountId)`.
5. Jira payload is Zod-validated.
6. Retrieved key and optional issue ID are compared with Forge context.
7. `buildJiraIssueIntelligence()` creates artifact, evidence, graph, risk, impact, and completeness output.
8. Backend and frontend Zod validate the success response.

## Phase 1 search boundary

Active Phase 1 resolver schemas accept only `jira`; the default source is Jira. The resolver instantiates only `JiraConnector`. The complete input is Zod-validated before connector selection, so explicit Confluence or Bitbucket values—including mixed Jira/unsupported source arrays—are rejected before any connector runs. The frontend currently presents Jira issue intelligence only and does not advertise cross-product search.
