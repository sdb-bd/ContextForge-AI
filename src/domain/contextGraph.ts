import Graph from "graphology";
import { ArtifactSchema, RelationshipSchema, TrustedJiraEvidenceSchema, type Artifact, type Relationship } from "./contracts";

function stableValue(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "undefined";
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableValue(object[key])}`).join(",")}}`;
}

function artifactsEqual(left: Artifact, right: Artifact): boolean {
  return left.id === right.id &&
    left.tenantId === right.tenantId &&
    left.kind === right.kind &&
    left.title === right.title &&
    left.source === right.source &&
    left.sourceUrl === right.sourceUrl &&
    left.updatedAt === right.updatedAt &&
    stableValue(left.metadata) === stableValue(right.metadata);
}

function relationshipsEqual(left: Relationship, right: Relationship): boolean {
  return left.id === right.id &&
    left.tenantId === right.tenantId &&
    left.sourceId === right.sourceId &&
    left.targetId === right.targetId &&
    left.kind === right.kind &&
    left.weight === right.weight &&
    stableValue(left.evidence) === stableValue(right.evidence);
}

export class ContextGraph {
  private readonly graph = new Graph({ type: "mixed", multi: true });
  private readonly maxNodes = 250;
  private readonly maxEdges = 500;

  constructor(private readonly tenantId: string) {}

  addArtifact(artifact: Artifact): void {
    const parsed = ArtifactSchema.safeParse(artifact);
    if (!parsed.success) throw new Error("Invalid graph artifact");
    if (artifact.tenantId !== this.tenantId) {
      throw new Error("Tenant mismatch");
    }
    if (this.graph.order >= this.maxNodes && !this.graph.hasNode(artifact.id)) {
      throw new Error("Graph node limit exceeded");
    }
    const existing = this.graph.hasNode(artifact.id);
    if (existing) {
      const current = this.graph.getNodeAttributes(artifact.id) as Artifact;
      if (!artifactsEqual(current, artifact)) {
        throw new Error("Conflicting duplicate artifact");
      }
      return;
    }

    if (!this.graph.hasNode(artifact.id)) {
      this.graph.addNode(artifact.id, { ...artifact });
    }
  }

  addRelationship(relationship: Relationship): void {
    const parsed = RelationshipSchema.safeParse(relationship);
    if (!parsed.success) throw new Error("Invalid graph relationship");
    for (const evidence of parsed.data.evidence) {
      if (evidence.status === "confirmed" &&
          (evidence.sourceType === "jira_issue" || evidence.sourceType === "jira_link") &&
          !TrustedJiraEvidenceSchema.safeParse(evidence).success) {
        throw new Error("Trusted Jira relationship evidence required");
      }
    }
    if (relationship.tenantId !== this.tenantId) {
      throw new Error("Tenant mismatch");
    }
    if (!this.graph.hasNode(relationship.sourceId) || !this.graph.hasNode(relationship.targetId)) {
      throw new Error("Relationship endpoints must be artifacts in the graph");
    }
    if (this.graph.size >= this.maxEdges && !this.graph.hasEdge(relationship.id)) {
      throw new Error("Graph edge limit exceeded");
    }
    if (this.graph.hasEdge(relationship.id)) {
      const current = this.graph.getEdgeAttributes(relationship.id) as unknown as {
        tenantId?: string;
        sourceId?: string;
        targetId?: string;
        kind?: Relationship["kind"];
        weight?: number;
        evidence?: Relationship["evidence"];
      };
      const sourceId = this.graph.source(relationship.id);
      const targetId = this.graph.target(relationship.id);
      const existing: Relationship = {
        id: relationship.id,
        tenantId: current.tenantId ?? this.tenantId,
        sourceId,
        targetId,
        kind: current.kind ?? relationship.kind,
        weight: current.weight ?? relationship.weight,
        evidence: current.evidence ?? [],
      };
      if (!relationshipsEqual(existing, relationship)) {
        throw new Error("Conflicting duplicate relationship");
      }
      return;
    }
    this.graph.addEdgeWithKey(relationship.id, relationship.sourceId, relationship.targetId, {
      tenantId: relationship.tenantId,
      kind: relationship.kind,
      weight: relationship.weight,
      evidence: relationship.evidence,
    });
  }

  dependenciesOf(artifactId: string): Artifact[] {
    if (!this.graph.hasNode(artifactId)) return [];
    return this.graph.outNeighbors(artifactId).map((id) => this.graph.getNodeAttribute(id, "kind") ? this.graph.getNodeAttributes(id) as Artifact : undefined).filter((value): value is Artifact => Boolean(value));
  }

  impactedBy(artifactId: string): Artifact[] {
    if (!this.graph.hasNode(artifactId)) return [];
    return this.graph.inNeighbors(artifactId).map((id) => this.graph.getNodeAttributes(id) as Artifact);
  }

  dependencyClosure(artifactId: string): Artifact[] {
    return this.traverseClosure(artifactId, "out");
  }

  impactedClosure(artifactId: string): Artifact[] {
    return this.traverseClosure(artifactId, "in");
  }

  private traverseClosure(artifactId: string, direction: "in" | "out"): Artifact[] {
    if (!this.graph.hasNode(artifactId)) return [];
    const visited = new Set<string>([artifactId]);
    const pending = [artifactId];
    while (pending.length > 0) {
      const current = pending.shift();
      if (!current) continue;
      const neighbors = direction === "out"
        ? this.graph.outNeighbors(current)
        : this.graph.inNeighbors(current);
      for (const neighbor of neighbors) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        pending.push(neighbor);
      }
    }
    visited.delete(artifactId);
    return [...visited].sort().map((id) => this.graph.getNodeAttributes(id) as Artifact);
  }

  hasCycle(): boolean {
    const state = new Map<string, "visiting" | "visited">();
    const visit = (nodeId: string): boolean => {
      if (state.get(nodeId) === "visiting") return true;
      if (state.get(nodeId) === "visited") return false;
      state.set(nodeId, "visiting");
      for (const neighbor of this.graph.outNeighbors(nodeId)) {
        if (visit(neighbor)) return true;
      }
      state.set(nodeId, "visited");
      return false;
    };
    return this.graph.nodes().some((nodeId) => visit(nodeId));
  }

  neighbors(artifactId: string): Artifact[] {
    if (!this.graph.hasNode(artifactId)) return [];
    return this.graph.neighbors(artifactId).map((id) => this.graph.getNodeAttributes(id) as Artifact);
  }

  export(): { nodes: unknown[]; edges: unknown[] } {
    return {
      nodes: this.graph.nodes().map((id) => ({ id, ...this.graph.getNodeAttributes(id) })),
      edges: this.graph.edges().map((id) => ({
        id,
        source: this.graph.source(id),
        target: this.graph.target(id),
        ...this.graph.getEdgeAttributes(id),
      })),
    };
  }
}
