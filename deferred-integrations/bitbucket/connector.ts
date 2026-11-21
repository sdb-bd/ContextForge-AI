import api, { route } from "@forge/api";
import { z } from "zod";
import type { Artifact } from "../../src/domain/contracts";
import type { Connector } from "../../src/backend/connectors/types";

const BitbucketRepositorySchema = z.object({
  uuid: z.string(),
  name: z.string(),
  updated_on: z.string().optional(),
  links: z.object({ html: z.object({ href: z.string().optional() }).optional() }).optional(),
});

const BitbucketSearchSchema = z.object({
  values: z.array(BitbucketRepositorySchema).default([]),
});

export class BitbucketConnector implements Connector {
  readonly name = "bitbucket" as const;

  async search(query: string, tenantId: string, accountId: string): Promise<Artifact[]> {
    if (!query.trim()) return [];
    const response = await api.asUser(accountId).requestBitbucket(route`/2.0/repositories?role=member&q=${encodeURIComponent(`name~"${query}"`)}&pagelen=25`);
    if (!response.ok) throw new Error(`Bitbucket connector returned HTTP ${response.status}`);
    const payload = BitbucketSearchSchema.parse(await response.json());
    return payload.values.map((repository) => ({
      id: `bitbucket:${repository.uuid}`,
      tenantId,
      kind: "repository" as const,
      title: repository.name,
      source: "bitbucket" as const,
      updatedAt: repository.updated_on,
      sourceUrl: repository.links?.html?.href,
      metadata: { uuid: repository.uuid },
    }));
  }
}
