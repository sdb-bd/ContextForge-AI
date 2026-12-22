import { z } from "zod";

export const ArtifactKindSchema = z.enum([
  "issue",
  "page",
  "repository",
  "pull_request",
  "commit",
  "decision",
  "service",
]);

export function isTrustedAtlassianHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" ||
        url.username !== "" ||
        url.password !== "" ||
        url.port !== "" ||
        url.search !== "" ||
        url.hash !== "" ||
        url.hostname.endsWith(".")) return false;
    const hostname = url.hostname.toLowerCase();
    if (hostname === "api.atlassian.com") {
      return url.pathname.startsWith("/ex/jira/");
    }
    if (hostname.endsWith(".atlassian.net")) {
      return hostname.length > ".atlassian.net".length;
    }
    if (hostname.endsWith(".jira.com")) {
      return hostname.length > ".jira.com".length;
    }
    return false;
  } catch {
    return false;
  }
}

export const ArtifactSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  kind: ArtifactKindSchema,
  title: z.string().min(1).max(500),
  source: z.enum(["jira", "confluence", "bitbucket", "teamwork"]),
  sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl).optional(),
  updatedAt: z.string().datetime().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const EvidenceSourceTypeSchema = z.enum([
  "jira_issue",
  "jira_link",
  "local_fixture",
  "derived",
  "inferred",
  "unknown",
]);
export const EvidenceStatusSchema = z.enum([
  "confirmed",
  "partial",
  "missing",
  "unverified",
]);

export const EvidenceSchema = z.object({
  artifactId: z.string().min(1),
  quote: z.string().max(2000).optional(),
  observedAt: z.string().datetime(),
  connector: z.enum(["jira", "confluence", "bitbucket", "teamwork"]),
  sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl, "Evidence source URL must be a trusted HTTPS Atlassian host").optional(),
  retrievedBy: z.string().min(1).optional(),
  sourceType: EvidenceSourceTypeSchema.default("unknown"),
  sourceIssueId: z.string().min(1).optional(),
  status: EvidenceStatusSchema.default("unverified"),
}).superRefine((evidence, ctx) => {
  if (evidence.sourceType === "unknown" && evidence.status === "confirmed") {
    ctx.addIssue({ code: "custom", message: "Unknown evidence cannot be confirmed" });
  }
  if (["derived", "inferred", "local_fixture"].includes(evidence.sourceType) &&
      evidence.status === "confirmed") {
    ctx.addIssue({ code: "custom", message: "Derived, inferred, and fixture evidence cannot be confirmed" });
  }
  if (["jira_issue", "jira_link"].includes(evidence.sourceType) &&
      evidence.status === "confirmed" &&
      (!evidence.sourceIssueId || !evidence.sourceUrl)) {
    ctx.addIssue({ code: "custom", message: "Confirmed Jira evidence requires source issue identity and URL" });
  }
});

export const TrustedJiraEvidenceSchema = EvidenceSchema.superRefine((evidence, ctx) => {
  if (evidence.connector !== "jira") {
    ctx.addIssue({ code: "custom", message: "Trusted evidence connector must be jira" });
  }
  if (evidence.sourceType !== "jira_issue" && evidence.sourceType !== "jira_link") {
    ctx.addIssue({ code: "custom", message: "Trusted Jira evidence source type must be jira_issue or jira_link" });
  }
  if (evidence.status !== "confirmed") {
    ctx.addIssue({ code: "custom", message: "Trusted Jira evidence must be confirmed" });
  }
  if (!evidence.sourceIssueId?.trim()) {
    ctx.addIssue({ code: "custom", message: "Trusted Jira evidence requires a source issue ID" });
  }
  if (!evidence.sourceUrl || !isTrustedAtlassianHttpsUrl(evidence.sourceUrl)) {
    ctx.addIssue({ code: "custom", message: "Trusted Jira evidence requires a valid HTTPS Atlassian source URL" });
  }
});

export const CallerEvidenceSchema = EvidenceSchema.refine((evidence) =>
  evidence.status !== "confirmed" &&
  evidence.sourceType !== "jira_issue" &&
  evidence.sourceType !== "jira_link",
  "Caller-supplied evidence must not claim source-confirmed Jira provenance");

export const RelationshipSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  sourceId: z.string().min(1),
  targetId: z.string().min(1),
  kind: z.enum([
    "depends_on",
    "blocks",
    "implements",
    "documents",
    "owns",
    "references",
    "changes",
  ]),
  weight: z.number().min(0).max(1).default(1),
  evidence: z.array(EvidenceSchema).default([]),
});

export type ArtifactKind = z.infer<typeof ArtifactKindSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type Relationship = z.infer<typeof RelationshipSchema>;
