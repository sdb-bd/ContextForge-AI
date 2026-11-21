import type { Artifact } from "../../domain/contracts";

export interface Connector {
  readonly name: "jira" | "confluence" | "bitbucket" | "teamwork";
  search(query: string, tenantId: string, accountId: string): Promise<Artifact[]>;
}

export interface ConnectorContext {
  tenantId: string;
  accountId: string;
}
