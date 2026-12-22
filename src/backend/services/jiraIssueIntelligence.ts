import { z } from "zod";
import {
  buildJiraIssueIntelligence,
  JiraIssueIntelligenceInputSchema,
  JiraIssueIntelligenceResponseSchema,
} from "../../domain/jiraIssueIntelligence";
import type { JiraIssue } from "../connectors/jira";
import { JiraConnectorError } from "../connectors/jira";

export interface JiraIssueReader {
  getIssue(issueKey: string, tenantId: string, accountId: string, issueId?: string): Promise<JiraIssue>;
}

export interface ResolverContext {
  cloudId?: string;
  accountId?: string;
  siteUrl?: string;
  installContext?: unknown;
}

const IssueIntelligenceInput = z.object({
  issueKey: JiraIssueIntelligenceInputSchema.shape.issueKey,
  issueId: z.string().regex(/^\d+$/).optional(),
}).strict();

export async function handleJiraIssueIntelligence(
  payload: unknown,
  context: ResolverContext | undefined,
  reader: JiraIssueReader,
  observedAt = new Date().toISOString(),
) {
  const tenantId = context?.cloudId;
  const accountId = context?.accountId;
  if (!tenantId?.trim() || !accountId?.trim()) {
    return {
      status: "forbidden",
      code: "AUTH_CONTEXT_REQUIRED",
      message: "An authenticated Atlassian tenant and invoking user are required.",
    };
  }

  const parsed = IssueIntelligenceInput.safeParse(payload);
  if (!parsed.success) {
    return {
      status: "invalid",
      code: "INVALID_INPUT",
      message: "The Jira issue key or site context is invalid.",
    };
  }

  try {
    const issue = await reader.getIssue(parsed.data.issueKey, tenantId, accountId, parsed.data.issueId);
    if (context?.siteUrl) {
      try {
        const resolverUrl = new URL(context.siteUrl);
        const issueUrl = new URL(issue.self);
        const allowedResolver =
          resolverUrl.protocol === "https:" &&
          resolverUrl.username === "" &&
          resolverUrl.password === "" &&
          resolverUrl.port === "" &&
          resolverUrl.search === "" &&
          resolverUrl.hash === "" &&
          (!resolverUrl.pathname || resolverUrl.pathname === "/");
        const proxyMatch = issueUrl.hostname === "api.atlassian.com"
          ? issueUrl.pathname.match(/^\/ex\/jira\/([^/]+)\//)
          : null;
        const tenantMatches =
          issueUrl.hostname === "api.atlassian.com"
            ? proxyMatch?.[1] === tenantId
            : resolverUrl.origin === issueUrl.origin;
        if (!allowedResolver || !tenantMatches) {
          return {
            status: "error",
            code: "ISSUE_CONTEXT_MISMATCH",
            message: "Jira returned an issue that does not match the requested tenant site.",
          };
        }
      } catch {
        return {
          status: "error",
          code: "ISSUE_CONTEXT_MISMATCH",
          message: "Jira returned an issue that does not match the requested tenant site.",
        };
      }
    }
    if (issue.key !== parsed.data.issueKey ||
      (parsed.data.issueId && issue.id !== parsed.data.issueId)) {
      return {
        status: "error",
        code: "ISSUE_CONTEXT_MISMATCH",
        message: "Jira returned an issue that does not match the requested issue context.",
      };
    }
    const response = {
      status: "success",
      ...buildJiraIssueIntelligence(
        tenantId,
        accountId,
        issue,
        observedAt,
        context?.siteUrl,
      ),
    };
    const validated = JiraIssueIntelligenceResponseSchema.safeParse(response);
    if (!validated.success) {
      return {
        status: "error",
        code: "INVALID_OUTPUT",
        message: "Generated Jira issue intelligence failed output validation.",
      };
    }
    return validated.data;
  } catch (error) {
    if (error instanceof JiraConnectorError) {
      return {
        status: error.code === "forbidden" ? "forbidden" :
          error.code === "rate_limited" ? "rate_limited" :
          error.code === "not_found" ? "not_found" : "error",
        code: error.code,
        message: error.message,
      };
    }
    return {
      status: "error",
      code: "INTERNAL_ERROR",
      message: "Jira issue intelligence could not be generated.",
    };
  }
}
