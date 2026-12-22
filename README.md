# ContextForge AI

**Theme:** Build with context. Ship with confidence.

ContextForge AI is an original Engineering Decision Intelligence application for Atlassian Forge. It presents Jira issue context, evidence, dependencies, risks, and release readiness through a Jira issue panel.

## Problem statement

Engineering teams often evaluate Jira issues without a unified view of provenance, blocking relationships, missing issue context, and potential change impact. Context is distributed across issue fields and engineering artifacts, while decisions are difficult to audit and repeat.

## Why ContextForge AI exists

ContextForge AI organizes issue context into a traceable engineering graph. It is designed to turn an issue record into evidence-linked findings rather than presenting unsupported AI conclusions.

## Core solution

For an issue opened in Jira:

1. The Custom UI receives issue key and optional issue ID from Jira context.
2. The Forge resolver validates the invoking tenant and account.
3. The Jira connector retrieves the issue through `api.asUser(accountId)`.
4. Zod validates the Jira payload and generated response.
5. The application builds an artifact, evidence records, graph relationships, context-completeness score, risks, dependencies, impact, and release-readiness result.
6. The frontend displays loading, empty, forbidden, rate-limit, and error states without invented Jira data.

## Unique value

The product's distinct value is its evidence-first domain model: findings reference source artifacts and provenance, tenant mismatches are rejected, and unsupported integrations are not activated by domain types or deferred connector files.

## Implemented Phase 1 capabilities

- Jira issue panel manifest.
- Invoking-user Jira issue retrieval.
- Zod validation of Jira, resolver, domain, and frontend response data.
- Evidence and hashed invoking-user provenance records.
- Engineering Context Graph construction.
- Blocking-link, missing-description, missing-assignee, overdue, and context-completeness findings.
- Change-impact dependency and impacted-artifact traversal.
- Release-readiness state derived from high-severity findings.
- Loading, empty, forbidden, rate-limit, and error frontend states.

These capabilities are source-implemented and locally tested. Live Jira retrieval and panel installation remain externally unverified.

## Active integration boundary

**Phase 1 active integration:** Jira only.

Deferred and not implemented as active integrations:

- Confluence
- Bitbucket
- Teamwork Graph
- Rovo Agent
- Rovo MCP

A preserved Bitbucket connector and historical MCP placeholder remain outside `src/` and are not imported or registered. For authoritative status, see [Integration Matrix](docs/INTEGRATION_MATRIX.md) and [Implementation Tracker](docs/IMPLEMENTATION_TRACKER.md).

## Engineering Context Graph

Graphology stores ContextForge artifacts and relationships. The application owns domain semantics rather than exposing graph-library objects as the product contract. Tenant identity is checked before graph nodes or relationships are accepted.

## Context completeness

The Jira issue workflow calculates a 0–100 completeness score from six checks: description, assignee, priority, due date, project, and labels. Missing fields are returned explicitly and linked to the relevant evidence workflow.

## Evidence-backed change intelligence

Risk findings carry source artifact IDs and evidence records contain observation time, Jira source URL, and hashed invoking-account provenance. Raw account IDs are not returned in generated evidence.

## Architecture

- **Forge backend:** `@forge/resolver`
- **Jira API:** `@forge/api` with `api.asUser(accountId)`
- **Contract validation:** Zod
- **Graph model and traversal:** Graphology
- **Frontend:** React and `@xyflow/react`
- **Custom UI:** Atlassian Forge Custom UI
- **Manifest:** Jira issue panel with `read:jira-work`

The application is a modular monolith. Graph state is currently in memory and is not a persistent cross-request temporal store.

## Technology stack

- Node.js and TypeScript
- React
- Vite
- Atlassian Forge
- Zod
- Graphology
- React Flow
- npm

## Install dependencies

Use Node.js compatible with the Forge CLI:

```bash
npm install
```

The repository lockfile pins dependency resolution.

## Local validation

```bash
npm run typecheck
npm test
npm run build:frontend
npm run forge:validate
npm audit --omit=dev
git diff --check
```

Forge lint verifies manifest and source structure; it does not verify deployment or live Jira access.

## Forge development prerequisites

- Node.js compatible with the installed Forge CLI.
- A registered Atlassian Forge app.
- The app ID in `manifest.yml`.
- An authenticated Forge CLI session.
- A compatible Atlassian developer environment.

Do not run `forge register` for an already registered app. Do not deploy or install unless the owner explicitly authorizes it.

## Jira test prerequisites

Live Jira verification requires:

- An authorized Atlassian test site.
- An installed app instance.
- An invoking user with access to a test Jira issue.
- Evidence of issue retrieval, permission denial behavior, and frontend rendering.

No real Jira test site was used in the current local implementation evidence.

## Judge demonstration workflow

After a judge or owner has an authorized Forge installation:

1. Open a Jira issue on the test site.
2. Open the ContextForge Engineering Intelligence issue panel.
3. Confirm issue context is validated.
4. Confirm the panel shows the issue title and status.
5. Review evidence-backed completeness, risk, impact, and release-readiness results.
6. Use the Refresh action to repeat the invoking-user retrieval.
7. Verify loading, forbidden, not-found, rate-limit, or error states without assuming success.

This workflow requires a live Forge installation and authorized Jira site.

## Limitations

- Live browser Jira issue REST access and deployed app UI are verified on the authorized demo site.
- Live Forge resolver Jira evidence is verified for CLSD-1 in the development deployment.
- Development deployment and app installation are verified.
- Graph and evidence state are in-memory.
- Real permission-denied, tenant, and rate-limit behavior require an authenticated test site.
- The full and production npm audits currently report 0 findings after removing the unnecessary project-local Forge CLI package.
- Forge CLI 16.2.0 is an externally managed global tool. It is not pinned or audited in the project lockfile.

## Security considerations

- Tenant identity comes from Forge `cloudId`.
- Jira calls use the invoking user's authorization.
- The manifest declares only `read:jira-work`.
- Zod validates external and generated payloads.
- Jira issue key and optional issue ID are checked against retrieved data.
- Raw invoking account IDs are not exposed in evidence records.
- Deferred integrations are not enabled by broad permissions or domain types.
- Source content and credentials are not logged.

## License

ContextForge AI is licensed under the MIT License in [LICENSE](LICENSE). Third-party package and license details are documented in [Dependency and License Inventory](docs/DEPENDENCY_LICENSE_INVENTORY.md) and [Third-Party Notices](THIRD_PARTY_NOTICES.md).

## Codegeist 2026 readiness

- [Codegeist requirements alignment](docs/CODEGEIST_2026_REQUIREMENTS.md)
- [Competition roadmap](docs/CODEGEIST_ROADMAP.md)
- [Internal judge scorecard](docs/JUDGE_SCORECARD.md)
- [Submission description](docs/SUBMISSION_DESCRIPTION.md)
- [Judge installation guide](docs/JUDGE_INSTALLATION_GUIDE.md)
- [Four-minute demo script](docs/DEMO_SCRIPT.md)
- [Submission package checklist](docs/SUBMISSION_PACKAGE_CHECKLIST.md)

These documents separate verified implementation evidence from planned, deferred and submission work. Live Jira, deployment, installation and bonus prize functionality remain unverified until independently evidenced.
