# Jira Site Discovery Report

## Discovery result

**VERIFIED**

- Demo site: `one-atlas-e7f2n.atlassian.net`
- Status: active
- Expires: 2027-03-20
- Jira product present
- Developer space: Srijon Dey
- The official `forge site provision` workflow provisioned the site without a paid-subscription prompt.

## Forge account

- Forge CLI: 16.2.0
- Forge whoami: authenticated
- Browser Jira account ID: `712020:f1e26c5a-ff19-48c1-b14b-22563954dea5`
- Browser `/rest/api/3/myself`: HTTP 200
- Existing developer space ID: `5d2447d9-e861-4623-8db9-9fb22b4a773f`

## Deployment and installation

- App ID: `ari:cloud:ecosystem::app/7d6e1b55-677a-4ccd-9d72-f63f5176995c`
- Environment: development
- Site: `one-atlas-e7f2n.atlassian.net`
- Product: Jira
- Scope: `read:jira-work`
- Installation status: Up-to-date
- Verified deployed version: 2.16.0
- No staging or production deployment.

## Jira sample data

| Work item | Jira ID | Status | Summary | Assignee | Due date | Issue links |
|---|---:|---|---|---|---|---:|
| CLSD-1 | 32200 | To Do | question on sanctions for lmno | Srijon Dey | None | 0 |
| CLSD-2 | 32201 | To Do | Issue xyz | 60ad2eb506bf0c006a432a17 | None | 0 |
| CLSD-3 | 32202 | To Do | export question on abc | Unassigned | None | 0 |

Browser REST results:

- CLSD-1: HTTP 200
- CLSD-2: HTTP 200
- CLSD-3: HTTP 200
- NOPE-999999: HTTP 404

## Live resolver verification

- The root cause of `PROXY_ERR` was account impersonation: the resolver used `api.asUser(accountId)`, which requires offline impersonation support.
- It was corrected to `api.asUser()` for the current issue-panel user.
- The live deployed resolver now returns live issue evidence for CLSD-1.
- Live UI result:
  - 67% context completeness
  - Missing due date and labels
  - Release readiness ready
  - 0 dependencies
  - 0 impacted artifacts
  - Cycle not detected
  - Confirmed `jira_issue` evidence

The live Jira issue `self` uses the Forge product proxy URL:

`api.atlassian.com/ex/jira/<cloud-id>/rest/api/3/issue/<issue-id>`

The domain validator and canonical source-link logic support this proxy shape and derive the evidence link from the trusted Forge site origin.
