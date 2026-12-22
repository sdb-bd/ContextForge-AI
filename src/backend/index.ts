import Resolver from "@forge/resolver";
import { z } from "zod";
import { JiraConnector } from "./connectors/jira";
import { ContextGraph } from "../domain/contextGraph";
import { EvidenceEngine } from "../domain/evidence";
import { analyzeDependencies, assessRisk, releaseReadiness } from "../domain/intelligence";
import { CallerEvidenceSchema, type Artifact, type Relationship } from "../domain/contracts";
import { handleJiraIssueIntelligence } from "./services/jiraIssueIntelligence";
import { Phase1SourceSchema, searchContext } from "./services/contextSearch";

const resolver = new Resolver();

const RiskInput = z.object({
  artifact: z.object({
    id: z.string().min(1),
    tenantId: z.string().min(1),
    kind: z.enum(["issue", "page", "repository", "pull_request", "commit", "decision", "service"]),
    title: z.string().min(1),
    source: Phase1SourceSchema,
  }).strict(),
  relationships: z.array(z.object({
    id: z.string(),
    tenantId: z.string(),
    sourceId: z.string(),
    targetId: z.string(),
    kind: z.enum(["depends_on", "blocks", "implements", "documents", "owns", "references", "changes"]),
    weight: z.number().min(0).max(1).optional(),
    evidence: z.array(CallerEvidenceSchema).max(100).default([]),
  }).strict()).max(500).default([]),
});

resolver.define("getJiraIssueIntelligence", async ({ payload, context }) => {
  return handleJiraIssueIntelligence(payload, context, new JiraConnector());
});

resolver.define("searchContext", async ({ payload, context }) => {
  const tenantId = context?.cloudId;
  const accountId = context?.accountId;
  if (!tenantId || !accountId) throw new Error("A tenant and invoking user are required");

  const artifacts = await searchContext(payload, tenantId, accountId, {
    jira: new JiraConnector(),
  });

  const graph = new ContextGraph(tenantId);
  for (const artifact of artifacts) graph.addArtifact(artifact);
  return {
    tenantId,
    artifacts,
    graph: graph.export(),
  };
});

resolver.define("analyzeImpact", async ({ payload, context }) => {
  const tenantId = context?.cloudId;
  const accountId = context?.accountId;
  if (!tenantId?.trim() || !accountId?.trim()) throw new Error("A tenant and invoking user are required");
  const input = z.object({
    artifactId: z.string().min(1),
    artifacts: z.array(z.object({ id: z.string(), tenantId: z.string(), kind: z.enum(["issue", "page", "repository", "pull_request", "commit", "decision", "service"]), title: z.string(), source: Phase1SourceSchema }).strict()).max(250).default([]),
    relationships: z.array(z.object({ id: z.string(), tenantId: z.string(), sourceId: z.string(), targetId: z.string(), kind: z.enum(["depends_on", "blocks", "implements", "documents", "owns", "references", "changes"]) }).strict()).max(500).default([]),
  }).strict().parse(payload);

  const graph = new ContextGraph(tenantId);
  for (const artifact of input.artifacts) graph.addArtifact(artifact as Artifact);
  for (const relationship of input.relationships) {
    graph.addRelationship({
      ...relationship,
      weight: 1,
      evidence: [],
    } as Relationship);
  }
  return analyzeDependencies(graph, input.artifactId);
});

resolver.define("assessReleaseRisk", async ({ payload, context }) => {
  const tenantId = context?.cloudId;
  const accountId = context?.accountId;
  if (!tenantId?.trim() || !accountId?.trim()) throw new Error("A tenant and invoking user are required");
  const input = RiskInput.parse(payload);
  if (input.artifact.tenantId !== tenantId) throw new Error("Tenant mismatch");
  const relationships = input.relationships.map((item) => ({
    ...item,
    weight: item.weight ?? 1,
    evidence: item.evidence,
  })) as Relationship[];
  const graph = new ContextGraph(tenantId);
  graph.addArtifact(input.artifact as Artifact);
  for (const relationship of relationships) {
    if (relationship.tenantId !== tenantId) throw new Error("Tenant mismatch");
    if (relationship.sourceId !== input.artifact.id && relationship.targetId !== input.artifact.id) {
      throw new Error("Relationship must involve the analyzed artifact");
    }
  }
  const risk = assessRisk(graph, input.artifact as Artifact, relationships);
  return releaseReadiness(risk);
});

resolver.define("getEvidenceSummary", async ({ payload, context }) => {
  const tenantId = context?.cloudId;
  const accountId = context?.accountId;
  if (!tenantId?.trim() || !accountId?.trim()) throw new Error("A tenant and invoking user are required");
  const input = z.object({
    artifactIds: z.array(z.string().min(1)).max(100),
    evidence: z.array(CallerEvidenceSchema).default([]),
  }).strict().parse(payload);
  const engine = new EvidenceEngine();
  for (const evidence of input.evidence) engine.add(evidence.artifactId, evidence);
  return {
    tenantId,
    summaries: input.artifactIds.map((artifactId) => ({
      artifactId,
      count: engine.provenanceCount(artifactId),
      evidence: engine.forArtifact(artifactId),
    })),
  };
});

export const handler = resolver.getDefinitions();
