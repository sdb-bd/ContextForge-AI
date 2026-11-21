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

export const EvidenceSchema = z.object({
  artifactId: z.string().min(1),
  quote: z.string().max(2000).optional(),
  observedAt: z.string().datetime(),
  connector: z.enum(["jira", "confluence", "bitbucket", "teamwork"]),
  sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl, "Evidence source URL must be a trusted HTTPS Atlassian host").optional(),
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
