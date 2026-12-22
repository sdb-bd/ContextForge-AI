import { z } from "zod";
import type { JiraIssue } from "../backend/connectors/jira";
import { ContextGraph } from "./contextGraph";
import { EvidenceEngine } from "./evidence";
import { isTrustedAtlassianHttpsUrl, TrustedJiraEvidenceSchema, type Artifact, type Evidence, type Relationship } from "./contracts";
import { createHash } from "node:crypto";

export const JiraIssueIntelligenceInputSchema = z.object({
  issueKey: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/, "Invalid Jira issue key"),
});

export function parseTrustedJiraSourceOrigin(selfUrl: string): string {
  if (!isTrustedAtlassianHttpsUrl(selfUrl)) {
    throw new Error("Trusted Jira source URL required");
  }
  const url = new URL(selfUrl);
  return url.origin;
}

export function normalizeJiraTimestamp(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : undefined;
}

export interface JiraIssueIntelligence {
  artifact: Artifact;
  evidence: Evidence[];
  graph: { nodes: unknown[]; edges: unknown[] };
  completeness: {
    score: number;
    missing: string[];
  };
  risk: Array<{
    code: string;
    severity: "low" | "medium" | "high";
    summary: string;
    evidenceArtifactIds: string[];
    basis: "source_confirmed" | "derived" | "inferred" | "missing_information";
  }>;
  impact: {
    dependencies: string[];
    impacted: string[];
    cycleDetected: boolean;
  };
  releaseReadiness: {
    status: "ready" | "blocked";
    blockerCount: number;
  };
}

export const JiraIssueIntelligenceResponseSchema = z.object({
  status: z.literal("success"),
  artifact: z.object({
    id: z.string(),
    tenantId: z.string(),
    kind: z.literal("issue"),
    title: z.string(),
    source: z.literal("jira"),
    sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl).optional(),
    updatedAt: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).default({}),
  }),
  evidence: z.array(TrustedJiraEvidenceSchema),
  graph: z.object({ nodes: z.array(z.unknown()), edges: z.array(z.unknown()) }),
  completeness: z.object({ score: z.number().min(0).max(100), missing: z.array(z.string()) }),
  risk: z.array(z.object({
    code: z.string(),
    severity: z.enum(["low", "medium", "high"]),
    summary: z.string(),
    evidenceArtifactIds: z.array(z.string()),
    basis: z.enum(["source_confirmed", "derived", "inferred", "missing_information"]),
  })),
  impact: z.object({ dependencies: z.array(z.string()), impacted: z.array(z.string()), cycleDetected: z.boolean() }),
  releaseReadiness: z.object({ status: z.enum(["ready", "blocked"]), blockerCount: z.number().min(0) }),
});

export function buildJiraIssueIntelligence(
  tenantId: string,
  accountId: string,
  issue: JiraIssue,
  observedAt: string,
  siteUrl?: string,
): JiraIssueIntelligence {
  const missing: string[] = [];
  const fields = issue.fields;
  if (!fields.description) missing.push("description");
  if (!fields.assignee) missing.push("assignee");
  if (!fields.priority) missing.push("priority");
  if (!fields.duedate) missing.push("due date");
  if (!fields.project) missing.push("project");
  if (!fields.labels?.length) missing.push("labels");

  const score = Math.round(((6 - missing.length) / 6) * 100);
  let trustedSiteUrl: string;
  if (siteUrl) {
    try {
      if (!isTrustedAtlassianHttpsUrl(siteUrl)) throw new Error("Invalid trusted Jira site");
      trustedSiteUrl = new URL(siteUrl).origin;
    } catch {
      throw new Error("Trusted Jira source URL required");
    }
  } else {
    trustedSiteUrl = parseTrustedJiraSourceOrigin(issue.self);
  }
  const sourceUrl = `${trustedSiteUrl}/browse/${encodeURIComponent(issue.key)}`;
  const evidence: Evidence[] = [{
    artifactId: `jira:${issue.key}`,
    observedAt,
    connector: "jira",
    sourceUrl,
    retrievedBy: `sha256:${createHash("sha256").update(accountId).digest("hex")}`,
    sourceType: "jira_issue",
    sourceIssueId: issue.id,
    status: "confirmed",
  }];

  const artifact: Artifact = {
    id: `jira:${issue.key}`,
    tenantId,
    kind: "issue",
    title: fields.summary,
    source: "jira",
    sourceUrl,
    updatedAt: normalizeJiraTimestamp(fields.updated),
    metadata: {
      issueKey: issue.key,
      jiraId: issue.id,
      projectKey: fields.project?.key,
      issueType: fields.issuetype?.name,
      status: fields.status?.name,
      assignee: fields.assignee?.displayName,
      labels: fields.labels,
      dueDate: fields.duedate,
    },
  };

  const graph = new ContextGraph(tenantId);
  graph.addArtifact(artifact);
  const relationships: Relationship[] = [];

  for (const link of fields.issuelinks) {
    const linked = link.outwardIssue ?? link.inwardIssue;
    if (!linked) continue;
    const linkedId = `jira:${linked.key}`;
    const linkedSourceUrl = `${trustedSiteUrl}/browse/${encodeURIComponent(linked.key)}`;
    graph.addArtifact({
      id: linkedId,
      tenantId,
      kind: "issue",
      title: linked.fields?.summary ?? linked.key,
      source: "jira",
      sourceUrl: linkedSourceUrl,
      metadata: { issueKey: linked.key, jiraId: linked.id, status: linked.fields?.status?.name },
    });
    const relationKind: Relationship["kind"] =
      link.outwardIssue ? (link.type.outward.toLowerCase().includes("block") ? "blocks" : "references") :
      (link.type.inward.toLowerCase().includes("block") ? "blocks" : "references");
    const linkEvidence: Evidence = {
      ...evidence[0],
      artifactId: linkedId,
      sourceUrl: linkedSourceUrl,
      sourceType: "jira_link",
      sourceIssueId: linked.id,
      status: "confirmed",
    };
    evidence.push(linkEvidence);
    const relationship: Relationship = {
      id: `jira-link:${issue.id}:${link.id}`,
      tenantId,
      sourceId: artifact.id,
      targetId: linkedId,
      kind: relationKind,
      weight: relationKind === "blocks" ? 1 : 0.7,
      evidence: [linkEvidence],
    };
    graph.addRelationship(relationship);
    relationships.push(relationship);
  }

  const evidenceEngine = new EvidenceEngine();
  evidenceEngine.add(artifact.id, evidence[0]);

  const risk: JiraIssueIntelligence["risk"] = [];
  if (missing.includes("description")) {
    risk.push({
      code: "MISSING_DESCRIPTION",
      severity: "medium",
      summary: "The issue has no description, reducing implementation and test context.",
      evidenceArtifactIds: [artifact.id],
      basis: "missing_information",
    });
  }
  if (missing.includes("assignee")) {
    risk.push({
      code: "NO_ASSIGNEE",
      severity: "low",
      summary: "The issue has no assignee.",
      evidenceArtifactIds: [artifact.id],
      basis: "missing_information",
    });
  }
  const blockers = relationships.filter((relationship) => relationship.kind === "blocks");
  if (blockers.length > 0) {
    risk.push({
      code: "BLOCKING_LINKS",
      severity: "high",
      summary: `The issue has ${blockers.length} blocking relationship(s).`,
      evidenceArtifactIds: blockers.map((relationship) => relationship.targetId),
      basis: "source_confirmed",
    });
  }

  if (fields.duedate) {
    const due = Date.parse(fields.duedate);
    if (Number.isFinite(due) && due < Date.parse(observedAt)) {
      risk.push({
        code: "OVERDUE",
        severity: "high",
        summary: "The issue due date is earlier than the evidence retrieval time.",
        evidenceArtifactIds: [artifact.id],
        basis: "derived",
      });
    }
  }

  const blockersCount = risk.filter((finding) => finding.severity === "high").length;
  const dependencies = graph.dependencyClosure(artifact.id).map((item) => item.id);
  const impacted = graph.impactedClosure(artifact.id).map((item) => item.id);
  const cycleDetected = graph.hasCycle();

  return {
    artifact,
    evidence,
    graph: graph.export(),
    completeness: { score, missing },
    risk,
    impact: { dependencies, impacted, cycleDetected },
    releaseReadiness: {
      status: blockersCount === 0 ? "ready" : "blocked",
      blockerCount: blockersCount,
    },
  };
}
