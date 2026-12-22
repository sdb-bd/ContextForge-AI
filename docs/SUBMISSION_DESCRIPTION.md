# ContextForge AI

## Short description

Evidence-backed change intelligence for Jira issue planning and release decisions.

## Problem

Engineering teams make planning and release decisions from issue fields and links that are incomplete, scattered, and difficult to trace. Generic summaries can hide missing context or present derived conclusions as facts.

## Solution

ContextForge AI is a read-only Atlassian Forge Jira issue panel that validates Jira issue data, constructs an explainable Engineering Context Graph, separates source-confirmed evidence from derived and missing information, and summarizes dependency, impact, and release-risk results.

## What judges can see

- Jira issue title and status
- Evidence provenance
- Missing issue context
- Blocking and reference relationships
- Dependency and impacted-artifact analysis
- Cycle detection
- Explainable release readiness
- Loading, empty, forbidden, rate-limit, and error states
- Validated Atlassian source links

## Technical implementation

The app uses the Forge resolver and Jira API, invoking Jira as the authenticated user. Zod validates Jira payloads, domain contracts, resolver inputs, and frontend responses. Graphology provides bounded deterministic graph traversal. React and React Flow render the issue panel and ContextForge graph. The app uses the existing least-privilege `read:jira-work` scope.

## Security and trust

- Tenant identity comes from trusted Forge context.
- Caller-supplied evidence cannot claim confirmed Jira provenance.
- Confirmed Jira evidence requires server-side Jira retrieval and validated Atlassian URLs.
- Caller-supplied graph data is not represented as verified Jira data.
- Linked-issue evidence is relationship evidence observed in the retrieved issue response unless the linked issue is independently retrieved.
- No Jira mutations or deferred integrations are registered.

## Status

Local implementation and tests are complete. Forge lint and authentication are verified. Production dependencies audit clean. Live Jira retrieval, deployment, installation, and hosted browser verification remain unverified until an authorized Jira test site is used.
