import type { Artifact } from "../../domain/contracts";
import type { Connector } from "./types";

export class TeamworkGraphConnector implements Connector {
  readonly name = "teamwork" as const;

  async search(_query: string, _tenantId: string, _accountId: string): Promise<Artifact[]> {
    throw new Error("Teamwork Graph integration requires a verified Forge app scope and endpoint.");
  }
}
