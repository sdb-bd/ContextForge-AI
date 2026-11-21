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

export const ArtifactSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  kind: ArtifactKindSchema,
  title: z.string().min(1).max(500),
  source: z.enum(["jira", "confluence", "bitbucket", "teamwork"]),
  sourceUrl: z.string().url().optional(),
  updatedAt: z.string().datetime().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const EvidenceSchema = z.object({
  artifactId: z.string().min(1),
  quote: z.string().max(2000).optional(),
  observedAt: z.string().datetime(),
  connector: z.enum(["jira", "confluence", "bitbucket", "teamwork"]),
  sourceUrl: z.string().url().optional(),
  retrievedBy: z.string().min(1).optional(),
});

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
