import Graph from "graphology";
import type { Artifact, Relationship } from "./contracts";

export class ContextGraph {
  private readonly graph = new Graph({ type: "mixed", multi: true });

  constructor(private readonly tenantId: string) {}

  addArtifact(artifact: Artifact): void {
    if (artifact.tenantId !== this.tenantId) {
      throw new Error("Tenant mismatch");
    }

    if (!this.graph.hasNode(artifact.id)) {
      this.graph.addNode(artifact.id, { ...artifact });
    }
  }

  addRelationship(relationship: Relationship): void {
    if (relationship.tenantId !== this.tenantId) {
      throw new Error("Tenant mismatch");
    }
    if (!this.graph.hasNode(relationship.sourceId) || !this.graph.hasNode(relationship.targetId)) {
      throw new Error("Relationship endpoints must be artifacts in the graph");
    }
    this.graph.addEdgeWithKey(relationship.id, relationship.sourceId, relationship.targetId, {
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
