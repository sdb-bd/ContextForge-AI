import type { Artifact, Relationship } from "./contracts";
import { ContextGraph } from "./contextGraph";

export interface RiskFinding {
  code: string;
  severity: "low" | "medium" | "high";
  summary: string;
  evidenceArtifactIds: string[];
}

export function analyzeDependencies(graph: ContextGraph, artifactId: string) {
  return {
    dependencies: graph.dependencyClosure(artifactId).map((artifact) => artifact.id),
    impacted: graph.impactedClosure(artifactId).map((artifact) => artifact.id),
    cycleDetected: graph.hasCycle(),
  };
}

export function assessRisk(
  graph: ContextGraph,
  artifact: Artifact,
  relationships: Relationship[],
): RiskFinding[] {
  const findings: RiskFinding[] = [];
  const outgoing = relationships.filter((item) => item.sourceId === artifact.id);
  const incoming = relationships.filter((item) => item.targetId === artifact.id);

  if (incoming.length >= 3) {
    findings.push({
      code: "HIGH_FAN_IN",
      severity: "high",
      summary: "This artifact is a dependency for at least three other artifacts.",
      evidenceArtifactIds: incoming.map((item) => item.sourceId),
    });
  }
  if (outgoing.length >= 5) {
    findings.push({
      code: "HIGH_FAN_OUT",
      severity: "medium",
      summary: "This artifact has a large dependency surface.",
      evidenceArtifactIds: outgoing.map((item) => item.targetId),
    });
  }
  if (!artifact.updatedAt) {
    findings.push({
      code: "STALE_METADATA",
      severity: "low",
      summary: "Connector data does not contain a verified update timestamp.",
      evidenceArtifactIds: [artifact.id],
    });
  }
  return findings;
}

export function releaseReadiness(risk: RiskFinding[]) {
  const blockers = risk.filter((finding) => finding.severity === "high");
  return {
    status: blockers.length === 0 ? "ready" : "blocked",
    blockerCount: blockers.length,
    findings: risk,
  };
}
