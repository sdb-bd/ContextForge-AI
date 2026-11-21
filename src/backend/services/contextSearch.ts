import { z } from "zod";
import type { Artifact } from "../../domain/contracts";

export const Phase1SourceSchema = z.enum(["jira"]);

export const SearchInputSchema = z.object({
  query: z.string().trim().min(1).max(200),
  sources: z.array(Phase1SourceSchema).default(["jira"]),
});

export interface SearchAdapter {
  search(query: string, tenantId: string, accountId: string): Promise<Artifact[]>;
}

export interface Phase1SearchConnectors {
  readonly jira: SearchAdapter;
}

export async function searchContext(
  payload: unknown,
  tenantId: string,
  accountId: string,
  connectors: Phase1SearchConnectors,
): Promise<Artifact[]> {
  const input = SearchInputSchema.parse(payload);
  const results = await Promise.all(
    input.sources.map((source) => connectors[source].search(input.query, tenantId, accountId)),
  );
  return results.flat();
}
