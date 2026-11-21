# Codegeist 2026 Competition Roadmap

This roadmap integrates competition readiness with the existing Jira-first implementation phases. It does not change active integration boundaries.

## Phase 1 — Forge Foundation

**Status: IMPLEMENTED / LIVE VERIFICATION BLOCKED**

- Forge manifest and resolver architecture.
- Jira issue panel and `read:jira-work`.
- Invoking-user Jira retrieval.
- Tenant, payload and output validation.
- Local unit/build/lint evidence.
- Real Jira retrieval and installation remain externally unverified.

## Phase 2 — Evidence and Context Engine

**Status: IMPLEMENTATION COMPLETE / LIVE VERIFICATION BLOCKED**

- Engineering Context Graph.
- Jira issue relationships.
- Evidence provenance and hashed account identity.
- Context completeness.
- Source traceability.
- Risk and release-readiness findings.
- Strict graph node/edge limits and duplicate prevention.
- Timeout/retry/error handling for Jira retrieval and search.
- Evidence provenance source type and status classification.
- Basis labels distinguishing source-confirmed, derived, inferred and missing information.
- Partial-evidence frontend state and evidence provenance display.

Next evidence needed:

- Live Jira issue fields and real issue-link data.
- Persistent graph only if a justified product requirement emerges.

## Phase 3 — Integration Intelligence

**Status: IN PROGRESS / JIRA ONLY**

- Jira-based contextual intelligence.
- Dependency analysis.
- Source provenance.
- Confluence and Bitbucket remain deferred.
- Teamwork Graph remains deferred.
- MCP and Rovo remain deferred.

## Phase 4 — Intelligence Quality

**Status: PARTIAL**

- Deterministic risk rules.
- Blocking, missing-context and overdue findings.
- Impact and readiness calculations.
- Remaining work:
  - Larger benchmark dataset.
  - Stable confidence indicators.
  - Contradiction detection.
  - Explainable recommendation templates.
  - Evaluation against known issue fixtures.

## Phase 5 — Bonus Prize Architecture

**Status: DEFERRED / FEASIBILITY REVIEW**

### Rovo Agent

Official tutorial patterns use `rovo:agent`, `action`, and Forge functions. Feasibility is moderate after Jira live verification.

Recommended scope:

- One read-only Jira issue analysis agent.
- One action to fetch the issue from the existing verified connector.
- No external mutation.
- Required: Rovo activation, action schemas, tests and live-agent demo.

### Rovo MCP

`rovo:mcp` is a supported Preview module and exposes actions as tools for Rovo Studio or configured external MCP clients.

Feasibility is moderate after live Jira retrieval:

- Expose one read-only Jira issue-analysis action.
- Keep a strict action input schema.
- Preserve invoking-user authorization.
- Verify site administrator enablement for external client exposure.
- Do not present MCP as implemented while it is only a placeholder.

### Teamwork Graph

**DEFERRED: architecture feasibility is NOT YET VERIFIED.**

Before implementation:

- Verify current official Teamwork Graph endpoint and scope.
- Verify preview/general availability.
- Verify available curated query names.
- Verify tenant and installation behavior.
- Verify demo data and permission constraints.

Do not assume an API, scope or query exists.

### Rovo Skills and Agent Connector

- Rovo Skills are separate preview modules.
- Implement only after core Agent behavior is live-tested.
- Agent Connector compatibility and demo value require separate verification.

## Phase 6 — Product Experience

**Status: IN PROGRESS**

Next work:

- Evidence inspector.
- Graph relationship details.
- Context-completeness visualization.
- Error and permission states.
- Responsive layout review.
- Accessibility pass.
- Reduced bundle size.

## Phase 7 — Quality, Security and Performance

**Status: LOCAL TESTING / LIVE BLOCKED**

- 41 local unit/security tests.
- Typecheck, frontend build and Forge lint.
- Independent source-URL and tenant-boundary review.
- Remaining work:
  - Live Jira integration test.
  - Live permission-denied test.
  - Live tenant isolation test.
  - Cross-browser UX testing.
  - Bundle/performance benchmark.
  - Development-toolchain audit remediation after compatible options are available.

## Phase 8 — Judge Readiness

**Status: NOT STARTED**

- Development deployment with explicit approval.
- Judge installation.
- Demo Jira data.
- End-to-end test script.
- Public YouTube video under five minutes.
- Devpost description and category selection.
- Installation link and final checklist.
- Deadline verification at 12:00 PM Pacific on December 22, 2026.

## Prioritized next implementation slice

1. Obtain explicit approval for development deployment.
2. Provision or verify an authorized Jira development site.
3. Deploy and install only the existing Jira-only app.
4. Record valid, missing, forbidden and malformed issue evidence.
5. Improve evidence inspector and graph UX.
6. Add deterministic evaluation fixtures.
7. Prototype one Rovo read-only action only after live Jira acceptance.
8. Assess MCP bonus with an independently approved Rovo Studio test.
9. Defer Teamwork Graph until official endpoint/scope evidence is available.
10. Prepare judge installation, video and Devpost submission.
