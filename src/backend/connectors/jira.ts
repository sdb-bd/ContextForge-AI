import api, { route } from "@forge/api";
import { z } from "zod";
import { isTrustedAtlassianHttpsUrl, type Artifact } from "../../domain/contracts";
import type { Connector } from "./types";

const JiraSearchIssueSchema = z.object({
  id: z.string().regex(/^\d+$/),
  key: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/),
  fields: z.object({
    summary: z.string(),
    updated: z.string().optional(),
  }),
});

const JiraSearchSchema = z.object({
  issues: z.array(JiraSearchIssueSchema).default([]),
});

export const JiraIssueSchema = z.object({
  id: z.string().regex(/^\d+$/),
  key: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/),
  self: z.string().superRefine((value, ctx) => {
    try {
      new URL(value);
    } catch {
      ctx.addIssue({ code: "custom", message: "Malformed Jira API URL" });
      return;
    }
    if (!isTrustedAtlassianHttpsUrl(value)) {
      ctx.addIssue({ code: "custom", message: "Jira API URL must be an HTTPS Atlassian host" });
    }
  }),
  fields: z.object({
    summary: z.string(),
    description: z.unknown().nullable().optional(),
    updated: z.string().optional(),
    created: z.string().optional(),
    duedate: z.string().nullable().optional(),
    project: z.object({
      id: z.string(),
      key: z.string(),
      name: z.string(),
    }).optional(),
    issuetype: z.object({ id: z.string(), name: z.string() }).optional(),
    priority: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
    status: z.object({ id: z.string(), name: z.string() }).optional(),
    assignee: z.object({ accountId: z.string(), displayName: z.string() }).nullable().optional(),
    labels: z.array(z.string()).default([]),
    issuelinks: z.array(z.object({
      id: z.string(),
      type: z.object({ name: z.string(), outward: z.string(), inward: z.string() }),
      outwardIssue: z.object({ id: z.string().regex(/^\d+$/), key: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/), fields: z.object({ summary: z.string().optional(), status: z.object({ name: z.string() }).optional() }).optional() }).optional(),
      inwardIssue: z.object({ id: z.string().regex(/^\d+$/), key: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/), fields: z.object({ summary: z.string().optional(), status: z.object({ name: z.string() }).optional() }).optional() }).optional(),
    })).default([]),
  }),
}).passthrough().superRefine((issue, ctx) => {
  try {
    const selfUrl = new URL(issue.self);
    const directIssuePath =
      selfUrl.pathname === `/rest/api/3/issue/${issue.id}` ||
      selfUrl.pathname === `/rest/api/2/issue/${issue.id}`;
    const proxyIssuePath = /^\/ex\/jira\/[^/]+\/rest\/api\/(?:3|2)\/issue\/[^/]+\/?$/.test(selfUrl.pathname) &&
      selfUrl.pathname.endsWith(`/issue/${issue.id}`);
    if (!directIssuePath && !proxyIssuePath) {
      ctx.addIssue({ code: "custom", message: "Jira self URL does not match issue ID" });
    }
  } catch {
    ctx.addIssue({ code: "custom", message: "Malformed Jira self URL" });
  }
});

export type JiraIssue = z.infer<typeof JiraIssueSchema>;

export function parseJiraIssuePayload(payload: unknown): JiraIssue {
  const parsed = JiraIssueSchema.safeParse(payload);
  if (!parsed.success) {
    throw new JiraConnectorError("Jira returned an invalid issue payload", "invalid_response", 502);
  }
  return parsed.data;
}

export class JiraConnectorError extends Error {
  constructor(
    message: string,
    readonly code: "forbidden" | "not_found" | "rate_limited" | "bad_gateway" | "invalid_response",
    readonly status: number,
  ) {
    super(message);
    this.name = "JiraConnectorError";
  }
}

const JIRA_REQUEST_TIMEOUT_MS = 15_000;
const JIRA_RETRY_ATTEMPTS = 2;
const JIRA_RETRY_DELAY_MS = 150;

interface JiraHttpResponse {
  readonly status: number;
  readonly ok: boolean;
  json(): Promise<unknown>;
}

export interface JiraRequestOptions {
  timeoutMs?: number;
  attempts?: number;
  retryDelayMs?: number;
}

export async function jiraRequest(
  operation: () => Promise<JiraHttpResponse>,
  options: JiraRequestOptions = {},
): Promise<JiraHttpResponse> {
  const timeoutMs = options.timeoutMs ?? JIRA_REQUEST_TIMEOUT_MS;
  const attempts = Math.min(Math.max(options.attempts ?? JIRA_RETRY_ATTEMPTS, 1), 3);
  const retryDelayMs = options.retryDelayMs ?? JIRA_RETRY_DELAY_MS;
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new JiraConnectorError("Jira request timed out", "bad_gateway", 504));
        }, timeoutMs);
      });
      const response = await Promise.race([operation(), timeout]);
      if (timer) clearTimeout(timer);
      if (response.status === 429 || (response.status >= 400 && response.status < 500)) {
        return response;
      }
      if (response.status >= 500 && attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
        continue;
      }
      return response;
    } catch (error) {
      if (timer) clearTimeout(timer);
      lastError = error;
      if (error instanceof JiraConnectorError) {
        if (error.code === "bad_gateway" && attempt < attempts - 1) {
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
          continue;
        }
        throw error;
      }
      if (attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastError instanceof JiraConnectorError
    ? lastError
    : new JiraConnectorError("Jira network request failed", "bad_gateway", 502);
}

export class JiraConnector implements Connector {
  readonly name = "jira" as const;

  async getIssue(issueKey: string, tenantId: string, accountId: string, issueId?: string): Promise<JiraIssue> {
    if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
      throw new JiraConnectorError("Invalid Jira issue key", "invalid_response", 400);
    }
    const fields = "summary,description,project,issuetype,priority,status,assignee,labels,updated,created,duedate,issuelinks";
    const issueIdentifier = issueId ?? issueKey;
    const response = await jiraRequest(() => api.asUser().requestJira(
      route`/rest/api/3/issue/${issueIdentifier}?fields=${fields}`,
    ));
    if (response.status === 401 || response.status === 403) {
      throw new JiraConnectorError("The invoking user is not authorized to access this Jira issue", "forbidden", response.status);
    }
    if (response.status === 404) {
      throw new JiraConnectorError("Jira issue not found or not accessible", "not_found", 404);
    }
    if (response.status === 429) {
      throw new JiraConnectorError("Jira rate limit reached", "rate_limited", 429);
    }
    if (!response.ok) {
      throw new JiraConnectorError("Jira retrieval failed", "bad_gateway", response.status);
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new JiraConnectorError("Jira returned an invalid issue payload", "invalid_response", 502);
    }
    const issue = parseJiraIssuePayload(payload);
    if (issue.key !== issueKey) {
      throw new JiraConnectorError("Jira returned a different issue than requested", "invalid_response", 502);
    }
    if (issueId && issue.id !== issueId) {
      throw new JiraConnectorError("Jira returned a different issue ID than the Forge issue context", "invalid_response", 502);
    }
    return issue;
  }

  async search(query: string, tenantId: string, _accountId: string): Promise<Artifact[]> {
    if (!query.trim()) return [];
    const response = await jiraRequest(() => api.asUser().requestJira(
      route`/rest/api/3/search/jql?jql=${encodeURIComponent(query)}&fields=summary,updated&maxResults=25`,
    ));
    if (response.status === 401 || response.status === 403) {
      throw new JiraConnectorError("The invoking user is not authorized to search Jira", "forbidden", response.status);
    }
    if (response.status === 429) {
      throw new JiraConnectorError("Jira rate limit reached", "rate_limited", 429);
    }
    if (!response.ok) throw new JiraConnectorError("Jira search failed", "bad_gateway", response.status);
    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new JiraConnectorError("Jira returned an invalid search payload", "invalid_response", 502);
    }
    const parsed = JiraSearchSchema.safeParse(json);
    if (!parsed.success) {
      throw new JiraConnectorError("Jira returned an invalid search payload", "invalid_response", 502);
    }
    const payload = parsed.data;
    return payload.issues.map((issue) => ({
      id: `jira:${issue.key}`,
      tenantId,
      kind: "issue" as const,
      title: issue.fields.summary,
      source: "jira" as const,
      updatedAt: issue.fields.updated,
      metadata: { issueKey: issue.key, jiraId: issue.id },
    }));
  }
}
