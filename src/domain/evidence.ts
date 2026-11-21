import type { Artifact, Evidence, Relationship } from "./contracts";

export interface EvidenceView {
  artifact: Artifact;
  evidence: Evidence[];
}

export class EvidenceEngine {
  constructor(private readonly evidenceByArtifact = new Map<string, Evidence[]>()) {}

  add(artifactId: string, evidence: Evidence): void {
    const values = this.evidenceByArtifact.get(artifactId) ?? [];
    values.push(evidence);
    this.evidenceByArtifact.set(artifactId, values);
  }

  forArtifact(artifactId: string): Evidence[] {
    return [...(this.evidenceByArtifact.get(artifactId) ?? [])];
  }

  relationshipEvidence(relationship: Relationship): Evidence[] {
    return relationship.evidence.map((item) => ({ ...item }));
  }

  provenanceCount(artifactId: string): number {
    return this.forArtifact(artifactId).length;
  }
}
