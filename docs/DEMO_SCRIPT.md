# ContextForge AI — Four-Minute Demo Script

## 0:00-0:25 — Problem

"Engineering teams make changes with issue context scattered across Jira fields, links, dependencies, and missing information. ContextForge AI turns an issue into an explainable evidence-backed change context."

## 0:25-0:55 — Open the app

"This is ContextForge AI in a Jira issue panel. It remains read-only and uses the current user's Jira permissions."

Show:
- The Jira issue title.
- Loading state.
- ContextForge branding.

## 0:55-1:40 — Evidence and completeness

"The app validates the Jira issue response, constructs source-confirmed issue evidence, and identifies missing context such as description, assignee, priority, due date, project, or labels."

Show:
- Context completeness score.
- Missing fields.
- Source link.
- Provenance label.

## 1:40-2:35 — Graph and impact

"Jira issue links become explicit ContextForge relationships. Blocking links, dependencies, impacted artifacts, and cycles are shown deterministically."

Show:
- Engineering Context Graph.
- Relationship labels.
- Dependency and impacted counts.
- Cycle status.

Clearly say:
"A linked issue is relationship evidence from the retrieved issue response unless it is independently retrieved."

## 2:35-3:20 — Risk and readiness

"Risk findings distinguish source-confirmed blocking relationships from missing information and derived conclusions. Release readiness is blocked only by the high-severity findings calculated by the app."

Show:
- Finding severity.
- Finding basis.
- Evidence IDs.
- Release readiness.

## 3:20-3:50 — Security and limitations

"ContextForge rejects tenant mismatches, malformed Jira responses, and caller-controlled confirmed provenance. The app is not currently presenting Confluence, Bitbucket, Rovo, MCP, or Atlassian Teamwork Graph as live integrations."

## 3:50-4:20 — Close

"Build with context. Ship with confidence. ContextForge AI gives software teams explainable evidence, impact, and release readiness without pretending missing context is confirmed."
