# ContextForge AI — Internal Judge Scorecard

This is an internal planning matrix, not a restatement or invention of official judging subcriteria. The official Codegeist rules remain authoritative.

## Technological Implementation

**Judges likely need to see**

- A functioning Forge app.
- Jira issue retrieval using user authorization.
- Tenant-safe backend behavior.
- Validated output and real frontend states.
- Reliable installation.

**Product strategy**

- Lead with the Jira issue panel and evidence-first result.
- Demonstrate Jira permission behavior honestly.
- Show source URLs and provenance without exposing account IDs.

**Concrete evidence**

- Jira issue panel manifest.
- `@forge/resolver` backend.
- `api.asUser(accountId)`.
- Zod contracts.
- Graphology graph and evidence engine.
- 61 local tests; Forge lint passes after authentication.

**Acceptance criteria**

- Live issue retrieval succeeds.
- Forbidden and missing issues show correct states.
- Issue key/ID mismatches are rejected.
- Evidence fields link to retrieved issue context.
- Judge installation succeeds.

**Current status:** Implemented, deployed and installed; live CLSD-1 resolver evidence verified.

## Design

**Judges likely need to see**

- Clear workflow and polished issue-panel UX.
- understandable graph, findings and readiness output.
- visible loading, empty and error states.

**Product strategy**

- Use an evidence inspector and graph relationship panel.
- Keep the issue panel focused on actionable findings.
- Preserve issue context while users inspect evidence.

**Acceptance criteria**

- Readable desktop layout.
- Loading/error/forbidden/rate-limit states.
- Graph and evidence can be inspected without confusion.
- Keyboard and basic accessibility review passes.

**Current status:** Base UI implemented; polish and evidence navigation remain incomplete.

## Potential Impact

**Judges likely need to see**

- A software-team problem that users recognize.
- A measurable workflow advantage.
- A credible path from issue context to decision readiness.

**Product strategy**

- Frame ContextForge as an evidence review aid for issue planning and release readiness.
- Demonstrate one issue with missing description, assignee, blocking links or overdue date.

**Acceptance criteria**

- Demo shows an understandable before/after.
- Findings are traceable to issue evidence.
- Release readiness changes for an evidence-backed reason.
- Limitations are clearly stated.

**Current status:** Core implementation exists; impact is not yet demonstrated live.

## Innovation / Idea

**Judges likely need to see**

- Original product logic beyond generic Jira summarization.
- Use of temporal context, provenance and graph relationships.

**Product strategy**

- Emphasize evidence-first graph intelligence.
- Explain context completeness and change impact.
- Keep deterministic rules separate from unsupported AI claims.

**Acceptance criteria**

- Unique value is evident in the demo.
- Graph relationships are explainable.
- Risk and readiness findings reference evidence IDs.
- Deferred integrations are not presented as active.

**Current status:** Strong domain foundation; benchmark and confidence indicators remain.

## Presentation

**Judges likely need to see**

- A concise public demo.
- Professional English documentation.
- Clear judge installation steps.
- Demonstrable product outcome.

**Product strategy**

- Use a 3–5 minute script:
  1. Problem.
  2. Open one Jira issue.
  3. Show evidence and graph.
  4. Show risk/impact/readiness.
  5. Demonstrate security and honest limitations.

**Acceptance criteria**

- Public YouTube video is under five minutes.
- English Devpost description is complete.
- Judge installation link and setup instructions are available.
- Demo contains no unauthorized copyrighted content.

**Current status:** Script, storyboard, and checklist prepared; recording blocked until a hosted Jira demo is available.
