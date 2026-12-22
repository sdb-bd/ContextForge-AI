# Codegeist 2026 Requirements Alignment

This document is a working competition checklist for ContextForge AI. It supplements, and does not replace, the official Codegeist rules and Atlassian documentation. Official rules supersede promotional descriptions.

## Primary goal

- Main category: **Apps for Software Teams**
- Theme: **Build with context. Ship with confidence.**
- Primary prize target: a coherent, Forge-native, judge-installable Jira issue intelligence app.

## Core project requirements

| Requirement | Current evidence | Status |
|---|---|---|
| Atlassian Forge app | Registered app ID, authenticated Forge CLI, and linted manifest are present | **VERIFIED locally** |
| At least one Atlassian product/platform integration | Jira issue panel and Jira API connector | **IMPLEMENTED; LIVE VERIFICATION BLOCKED** |
| Functional installation in judges' test environment | App deployed to development and installed on the authorized Jira demo site | **VERIFIED; public judge installation link not published** |
| Consistent operation on intended platform | Forge lint, Node 24 build, Custom UI build | **PARTIAL** |
| Original work and IP compliance | Greenfield implementation and project originality audit | **VERIFIED for repository presentation; external source comparison not performed** |
| Third-party license compliance | MIT project license, direct dependency inventory, third-party notice draft | **PARTIAL — transitive attribution remains incomplete** |
| Required installation instructions | README has setup and judge workflow | **PARTIAL — live judge site instructions require final test evidence** |
| English submission materials | Repository documentation is in English | **VERIFIED** |
| Working demonstration video under 5 minutes | Four-minute script and recording checklist prepared | **SCRIPT READY; RECORDING BLOCKED until hosted demo is available** |
| Public YouTube video | None | **NOT STARTED** |
| Devpost submission | None | **NOT STARTED** |
| Judges installation link | Development app installed on the authorized demo Jira site | **VERIFIED LOCALLY; public judge link not published** |
| Configuration/setup instructions | README and integration/security docs | **PARTIAL** |

## Main judging criteria

The five equally weighted judging criteria are treated as an internal delivery matrix:

| Criterion | Required evidence | Acceptance checklist |
|---|---|---|
| Technological Implementation | Real Forge resolver, Jira API call, validation, graph, evidence, security boundaries | Live Jira issue retrieval; real permission states; deployment/install evidence; 61 local tests |
| Design | Clear issue panel, graph, evidence and risk states | Accessible, responsive UI; no empty or misleading states; evidence navigation |
| Potential Impact | Engineering workflow benefit and measurable use case | Problem statement; demo scenario; outcome examples from real issues |
| Innovation/Idea | Evidence-first engineering context rather than generic issue summary | Explainability, provenance, context completeness, impact and readiness strategy |
| Presentation | Professional demo, docs and Devpost submission | Public under-five-minute video; judge installation; English narrative |

Internal criterion evidence must not imply official subcriteria not published in the rules.

## Prize strategy

### Primary

- **Main category: Apps for Software Teams** — primary goal. Eligibility evidence requires a working judge-installable app and a demonstrated software-team workflow.

### Optional bonus targets

| Bonus | Current status | Prerequisite |
|---|---|---|
| Best Agents — Rovo/Assignable agents | **DEFERRED** | Verified Rovo availability, `rovo:agent`, one or more read-only action modules, live agent safety/activation and demo |
| Best app with Atlassian MCP | **DEFERRED** | Verified `rovo:mcp` Preview compatibility, `action` tools, permissions, external/Studio behavior and live demo |
| Best apps with Teamwork Graph integration | **DEFERRED** | Verified Teamwork Graph endpoint, scope, query names, installation compatibility, tenant rules and demo data |
| Best Marketplace published app | **NOT STARTED / OUT OF IMMEDIATE SCOPE** | Marketplace listing and approved distribution process |

Eligibility for a bonus must not be claimed until implementation and verification evidence exist.

## Development site strategy

- The app is already registered; do not run `forge register`.
- Keep the configured app ID unchanged.
- Use Node.js 22.23.4+ or 24.22.1+ for Forge CLI compatibility.
- Authenticate with `forge login` or the configured supported CLI authentication flow.
- Provision or create a development site only with explicit owner approval.
- Verify Jira, Rovo and Confluence availability on the actual site.
- Use isolated seeded demo data and avoid modifying real issue state.
- Use development environment first: deploy explicitly, then install using the documented owner-approved command.
- Never infer demo-site availability from CLI environment records.

Recommended commands are documented in the README and must not be run unless authorized:

```bash
forge whoami
forge environments list
forge deploy -e development
forge install -e development
```

## Submission deliverables

- Working deployed and installed Forge app.
- Judge installation link or URL.
- Judge setup instructions.
- Demo data and demo script.
- Public YouTube video under five minutes.
- English Devpost description and project information.
- Category selection: Apps for Software Teams.
- Bonus evidence only for verified bonus implementations.
- Security, test and license evidence.

## Rules and IP

- Demonstrate original application implementation.
- Preserve third-party licenses and notices.
- Use no unauthorized copyrighted music or media.
- Submit English materials.
- Team representative eligibility and team details require owner confirmation.
- The official Codegeist rules and eligibility terms supersede this checklist.

## Deadline

The supplied deadline is **December 22, 2026, 12:00 PM Pacific Time**. It requires timezone-aware confirmation. Do not convert it to Bangladesh or local time by assumption.

Official submission-site verification was retried on 2026-12-20. Both Codegeist/Devpost endpoints returned HTTP 403, so this deadline and any rules should be rechecked on an accessible official submission page before submission. No deadline or rule change has been assumed.

As of 2026-12-22, the supplied deadline has passed according to the supplied timezone. Official submission sources returned HTTP 403 during verification. Submission status is not claimed.
