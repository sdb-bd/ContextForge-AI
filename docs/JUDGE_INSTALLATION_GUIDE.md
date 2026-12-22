# Judge Installation and Verification Guide

## Purpose

This guide describes the exact owner-authorized path for installing ContextForge AI on a Jira test site. The app is not deployed or installed yet.

## Prerequisites

- Owner access to an Atlassian developer account
- A Jira test site in the owner organization
- Forge CLI 16.2.0 authenticated:

```bash
forge whoami
npm run forge:validate
```

## Existing app

Do not register a new app. The manifest preserves:

```text
ari:cloud:ecosystem::app/7d6e1b55-677a-4ccd-9d72-f63f5176995c
```

## Deploy and install

After explicit owner authorization:

```bash
forge deploy -e development
forge install -e development --site <authorized-site>.atlassian.net --product Jira
```

## Judge workflow

1. Open an authorized Jira test issue.
2. Open the **ContextForge Engineering Intelligence** issue panel.
3. Confirm the issue title, status, and evidence state.
4. Review context completeness and missing fields.
5. Review blocking relationships, impact, and release readiness.
6. Expand evidence provenance and open the validated Jira source link.
7. Confirm that linked-issue evidence is described as relationship evidence, not an independently fetched issue.
8. Use Refresh and verify loading and error states.

## What judges should verify

- Issue retrieval uses the invoking Jira user's permissions.
- Missing, forbidden, and rate-limited states are visible and accurate.
- No fabricated evidence or live status appears.
- No Jira issue is mutated.
- The graph is ContextForge's Engineering Context Graph, not Atlassian Teamwork Graph.

## Troubleshooting

- **App not visible:** confirm installation on the selected Jira site and environment.
- **Panel is empty:** confirm the panel is opened from a Jira issue and the user can view it.
- **Forbidden:** confirm Jira permissions for the issue and project.
- **No issues found by lint:** authentication and lint are successful, but live Jira behavior still requires deployment and installation.
