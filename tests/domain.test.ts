import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  ArtifactSchema,
  CallerEvidenceSchema,
  EvidenceSchema,
  TrustedJiraEvidenceSchema,
} from "../src/domain/contracts";
import { ContextGraph } from "../src/domain/contextGraph";
import { EvidenceEngine } from "../src/domain/evidence";
import { assessRisk, releaseReadiness } from "../src/domain/intelligence";
import { buildJiraIssueIntelligence } from "../src/domain/jiraIssueIntelligence";
import { handleJiraIssueIntelligence } from "../src/backend/services/jiraIssueIntelligence";
import { jiraRequest, JiraConnectorError } from "../src/backend/connectors/jira";
import { parseJiraIssuePayload } from "../src/backend/connectors/jira";

test("Forge manifest serves the built frontend resource", () => {
  const manifest = fs.readFileSync("manifest.yml", "utf8");
  assert.match(manifest, /resources:\s*\n\s+- key: main\s*\n\s+path: dist\/frontend/);
});

test("Vite build uses relative asset paths for Forge CDN", () => {
  const config = fs.readFileSync("vite.config.ts", "utf8");
  assert.match(config, /base:\s*"\.\/"/);
});

test("Jira connector uses current-user auth instead of account impersonation", () => {
  const connector = fs.readFileSync("src/backend/connectors/jira.ts", "utf8");
  assert.doesNotMatch(connector, /asUser\(accountId\)/);
  assert.equal((connector.match(/api\.asUser\(\)/g) ?? []).length >= 2, true);
});

test("artifact contracts reject cross-tenant graph nodes", () => {
  const parsed = ArtifactSchema.parse({
    id: "jira:ENG-1",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Improve API resilience",
    source: "jira",
  });
  const graph = new ContextGraph("tenant-b");
  assert.throws(() => graph.addArtifact(parsed), /Tenant mismatch/);
});

test("context graph rejects cross-tenant relationships", () => {
  const graph = new ContextGraph("tenant-a");
  graph.addArtifact({
    id: "jira:ENG-1",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Tenant A issue",
    source: "jira",
    metadata: {},
  });
  graph.addArtifact({
    id: "jira:ENG-2",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Tenant A dependency",
    source: "jira",
    metadata: {},
  });
  assert.throws(() => graph.addRelationship({
    id: "cross-tenant",
    tenantId: "tenant-b",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "blocks",
    weight: 1,
    evidence: [],
  }), /Tenant mismatch/);
});

test("context graph rejects caller-controlled confirmed Jira relationship evidence", () => {
  const graph = new ContextGraph("tenant-a");
  graph.addArtifact({
    id: "jira:ENG-1",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Issue",
    source: "jira",
    metadata: {},
  });
  graph.addArtifact({
    id: "jira:ENG-2",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Linked issue",
    source: "jira",
    metadata: {},
  });
  assert.throws(() => graph.addRelationship({
    id: "fabricated-evidence",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "references",
    weight: 1,
    evidence: [{
      artifactId: "jira:ENG-2",
      observedAt: "2026-12-20T00:00:00.000Z",
      connector: "confluence",
      sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-2",
      sourceType: "jira_link",
      sourceIssueId: "999",
      status: "confirmed",
    }],
  }), /Trusted Jira relationship evidence/);
});

test("context graph rejects duplicate conflicting artifacts and duplicate edges", () => {
  const graph = new ContextGraph("tenant-a");
  graph.addArtifact({
    id: "jira:ENG-1",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Issue",
    source: "jira",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-1",
    metadata: {},
  });
  assert.throws(() => graph.addArtifact({
    id: "jira:ENG-1",
    tenantId: "tenant-a",
    kind: "repository",
    title: "Conflicting duplicate",
    source: "jira",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-1",
    metadata: {},
  }), /Conflicting duplicate artifact/);

  graph.addArtifact({
    id: "jira:ENG-2",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Linked issue",
    source: "jira",
    metadata: {},
  });
  const relationship = {
    id: "jira-link",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "blocks" as const,
    weight: 1,
    evidence: [],
  };
  graph.addRelationship(relationship);
  assert.doesNotThrow(() => graph.addRelationship(relationship));
  assert.equal((graph.export().edges[0] as { tenantId: string }).tenantId, "tenant-a");
});

test("context graph rejects conflicting duplicate relationship IDs", () => {
  const graph = new ContextGraph("tenant-a");
  for (const id of ["jira:ENG-1", "jira:ENG-2"]) {
    graph.addArtifact({
      id,
      tenantId: "tenant-a",
      kind: "issue",
      title: id,
      source: "jira",
      metadata: {},
    });
  }
  graph.addRelationship({
    id: "same-edge",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "blocks",
    weight: 1,
    evidence: [],
  });
  assert.throws(() => graph.addRelationship({
    id: "same-edge",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-2",
    targetId: "jira:ENG-1",
    kind: "blocks",
    weight: 1,
    evidence: [],
  }), /Conflicting duplicate relationship/);
  assert.throws(() => graph.addRelationship({
    id: "same-edge",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "depends_on",
    weight: 0.5,
    evidence: [],
  }), /Conflicting duplicate relationship/);
});

test("context graph enforces node and edge limits", () => {
  const nodeGraph = new ContextGraph("tenant-a");
  for (let index = 1; index <= 250; index += 1) {
    nodeGraph.addArtifact({
      id: `jira:ENG-${index}`,
      tenantId: "tenant-a",
      kind: "issue",
      title: `Issue ${index}`,
      source: "jira",
      metadata: {},
    });
  }
  assert.throws(() => nodeGraph.addArtifact({
    id: "jira:ENG-251",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Limit overflow",
    source: "jira",
    metadata: {},
  }), /Graph node limit exceeded/);
});

test("context graph rejects the 501st distinct relationship", () => {
  const graph = new ContextGraph("tenant-a");
  graph.addArtifact({
    id: "jira:center",
    tenantId: "tenant-a",
    kind: "issue",
    title: "Center issue",
    source: "jira",
    metadata: {},
  });
  for (let index = 1; index <= 249; index += 1) {
    graph.addArtifact({
      id: `jira:node-${index}`,
      tenantId: "tenant-a",
      kind: "issue",
      title: `Node ${index}`,
      source: "jira",
      metadata: {},
    });
  }
  for (let index = 1; index <= 500; index += 1) {
    const targetIndex = ((index - 1) % 249) + 1;
    graph.addRelationship({
      id: `edge-${index}`,
      tenantId: "tenant-a",
      sourceId: "jira:center",
      targetId: `jira:node-${targetIndex}`,
      kind: "references",
      weight: 1,
      evidence: [],
    });
  }
  assert.throws(() => graph.addRelationship({
    id: "edge-501",
    tenantId: "tenant-a",
    sourceId: "jira:center",
    targetId: "jira:node-1",
    kind: "references",
    weight: 1,
    evidence: [],
  }), /Graph edge limit exceeded/);
});

test("context graph detects fan-in and fan-out neighbors", () => {
  const tenantId = "tenant-a";
  const graph = new ContextGraph(tenantId);
  const artifacts = ["issue-a", "issue-b", "issue-c"].map((id) => ({
    id,
    tenantId,
    kind: "issue" as const,
    title: id,
    source: "jira" as const,
    metadata: {},
  }));
  for (const artifact of artifacts) graph.addArtifact(artifact);
  graph.addRelationship({
    id: "r1",
    tenantId,
    sourceId: "issue-a",
    targetId: "issue-b",
    kind: "depends_on",
    weight: 1,
    evidence: [],
  });
  assert.deepEqual(graph.dependenciesOf("issue-a").map((item) => item.id), ["issue-b"]);
  assert.deepEqual(graph.impactedBy("issue-b").map((item) => item.id), ["issue-a"]);
});

test("context graph computes deterministic transitive dependencies and impact", () => {
  const graph = new ContextGraph("tenant-a");
  for (const id of ["jira:ENG-1", "jira:ENG-2", "jira:ENG-3"]) {
    graph.addArtifact({
      id,
      tenantId: "tenant-a",
      kind: "issue",
      title: id,
      source: "jira",
      metadata: {},
    });
  }
  graph.addRelationship({
    id: "edge-1",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "depends_on",
    weight: 1,
    evidence: [],
  });
  graph.addRelationship({
    id: "edge-2",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-2",
    targetId: "jira:ENG-3",
    kind: "depends_on",
    weight: 1,
    evidence: [],
  });
  assert.deepEqual(graph.dependencyClosure("jira:ENG-1").map((item) => item.id), ["jira:ENG-2", "jira:ENG-3"]);
  assert.deepEqual(graph.impactedClosure("jira:ENG-3").map((item) => item.id), ["jira:ENG-1", "jira:ENG-2"]);
});

test("context graph detects cycles and traversal remains bounded", () => {
  const graph = new ContextGraph("tenant-a");
  for (const id of ["jira:ENG-1", "jira:ENG-2"]) {
    graph.addArtifact({
      id,
      tenantId: "tenant-a",
      kind: "issue",
      title: id,
      source: "jira",
      metadata: {},
    });
  }
  graph.addRelationship({
    id: "edge-1",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-1",
    targetId: "jira:ENG-2",
    kind: "depends_on",
    weight: 1,
    evidence: [],
  });
  graph.addRelationship({
    id: "edge-2",
    tenantId: "tenant-a",
    sourceId: "jira:ENG-2",
    targetId: "jira:ENG-1",
    kind: "depends_on",
    weight: 1,
    evidence: [],
  });
  assert.equal(graph.hasCycle(), true);
  assert.deepEqual(graph.dependencyClosure("jira:ENG-1").map((item) => item.id), ["jira:ENG-2"]);
});

test("evidence summary counts only linked evidence", () => {
  const evidence = new EvidenceEngine();
  evidence.add("jira:ENG-1", {
    artifactId: "jira:ENG-1",
    connector: "jira",
    observedAt: "2026-11-18T12:00:00.000Z",
    sourceType: "unknown",
    status: "unverified",
  });
  assert.equal(evidence.provenanceCount("jira:ENG-1"), 1);
  assert.equal(evidence.provenanceCount("jira:ENG-2"), 0);
});

test("evidence contracts reject malformed and non-Jira source URLs", () => {
  for (const sourceUrl of [
    "https://atlassian.net/browse/ENG-42",
    "https://jira.com/browse/ENG-42",
    "https://tenant-a.atlassian.net./browse/ENG-42",
    "http://tenant-a.atlassian.net/browse/ENG-42",
    "https://tenant-a.atlassian.net.evil.example/browse/ENG-42",
    "https://tenant-a.atlassian.net@evil.example/browse/ENG-42",
    "https://example.com/browse/ENG-42",
  ]) {
    assert.throws(() => EvidenceSchema.parse({
      artifactId: "jira:ENG-42",
      observedAt: "2026-11-18T12:00:00.000Z",
      connector: "jira",
      sourceUrl,
    }));
  }
});

test("evidence omissions become unknown and unverified, never confirmed", () => {
  const evidence = EvidenceSchema.parse({
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
  });
  assert.equal(evidence.sourceType, "unknown");
  assert.equal(evidence.status, "unverified");
});

test("caller evidence cannot claim confirmed Jira source provenance", () => {
  assert.equal(CallerEvidenceSchema.safeParse({
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
    sourceType: "jira_issue",
    status: "confirmed",
  }).success, false);
  assert.equal(CallerEvidenceSchema.safeParse({
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
    sourceType: "derived",
    status: "partial",
  }).success, true);
});

test("evidence provenance source/status combinations are enforced", () => {
  const base = {
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira" as const,
  };
  for (const sourceType of ["unknown", "derived", "inferred", "local_fixture"]) {
    assert.equal(EvidenceSchema.safeParse({
      ...base,
      sourceType,
      status: "confirmed",
    }).success, false);
  }
  assert.equal(EvidenceSchema.safeParse({
    ...base,
    sourceType: "unknown",
    status: "unverified",
  }).success, true);
  assert.equal(EvidenceSchema.safeParse({
    ...base,
    sourceType: "derived",
    status: "partial",
  }).success, true);
});

test("trusted Jira evidence accepts server-confirmed issue and link provenance", () => {
  const base = {
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira" as const,
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-42",
    sourceIssueId: "10001",
  };
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    sourceType: "jira_issue",
    status: "confirmed",
  }).success, true);
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    artifactId: "jira:ENG-43",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-43",
    sourceIssueId: "10002",
    sourceType: "jira_link",
    status: "confirmed",
  }).success, true);
});

test("trusted Jira evidence rejects non-Jira connectors and invalid provenance combinations", () => {
  const base = {
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-42",
    sourceIssueId: "10001",
  };
  for (const connector of ["confluence", "bitbucket", "teamwork"]) {
    assert.equal(TrustedJiraEvidenceSchema.safeParse({
      ...base,
      connector,
      sourceType: "jira_issue",
      status: "confirmed",
    }).success, false);
  }
  for (const sourceType of ["local_fixture", "derived", "inferred", "unknown"]) {
    assert.equal(TrustedJiraEvidenceSchema.safeParse({
      ...base,
      connector: "jira",
      sourceType,
      status: "confirmed",
    }).success, false);
  }
  for (const status of ["partial", "missing", "unverified"]) {
    assert.equal(TrustedJiraEvidenceSchema.safeParse({
      ...base,
      connector: "jira",
      sourceType: "jira_issue",
      status,
    }).success, false);
  }
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    connector: "jira",
    sourceType: "jira_issue",
    status: "confirmed",
    sourceIssueId: " ",
  }).success, false);
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    connector: "jira",
    sourceType: "jira_issue",
    status: "confirmed",
    sourceUrl: "https://evil.example/browse/ENG-42",
  }).success, false);
});

test("caller Jira-confirmed evidence is rejected in the shared backend contract", () => {
  assert.equal(CallerEvidenceSchema.safeParse({
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-42",
    sourceIssueId: "10001",
    sourceType: "jira_issue",
    status: "confirmed",
  }).success, false);
});

test("release readiness is blocked by high-severity fan-in", () => {
  const tenantId = "tenant-a";
  const artifact = {
    id: "service-payments",
    tenantId,
    kind: "service" as const,
    title: "Payments",
    source: "jira" as const,
    metadata: {},
  };
  const relationships = ["a", "b", "c"].map((sourceId) => ({
    id: `r-${sourceId}`,
    tenantId,
    sourceId,
    targetId: artifact.id,
    kind: "depends_on" as const,
    weight: 1,
    evidence: [],
  }));
  const risk = assessRisk(new ContextGraph(tenantId), artifact, relationships);
  assert.equal(releaseReadiness(risk).status, "blocked");
});

test("jira issue intelligence builds evidence-linked graph and context completeness", () => {
  const intelligence = buildJiraIssueIntelligence(
    "tenant-a",
    "account-a",
    {
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10001",
      fields: {
        summary: "Improve API resilience",
        description: "Retry transient failures",
        status: { id: "3", name: "In Progress" },
        priority: { id: "2", name: "High" },
        assignee: { accountId: "account-a", displayName: "A User" },
        labels: ["reliability"],
        duedate: null,
        project: { id: "1", key: "ENG", name: "Engineering" },
        issuetype: { id: "100", name: "Story" },
        updated: "2026-11-18T10:00:00.000Z",
        issuelinks: [],
      },
    },
    "2026-11-18T12:00:00.000Z",
  );
  assert.equal(intelligence.artifact.id, "jira:ENG-42");
  assert.equal(intelligence.evidence[0].connector, "jira");
  assert.match(intelligence.evidence[0].retrievedBy ?? "", /^sha256:[a-f0-9]{64}$/);
  assert.doesNotMatch(intelligence.evidence[0].retrievedBy ?? "", /account-a/);
  assert.equal(intelligence.completeness.score, 83);
  assert.equal(intelligence.releaseReadiness.status, "ready");
  assert.equal(intelligence.impact.cycleDetected, false);
});

test("linked-issue evidence comes only from the retrieved Jira issue link", () => {
  const intelligence = buildJiraIssueIntelligence(
    "tenant-a",
    "account-a",
    {
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10001",
      fields: {
        summary: "Main issue",
        labels: [],
        issuelinks: [{
          id: "101",
          type: { name: "Blocks", outward: "blocks", inward: "is blocked by" },
          outwardIssue: {
            id: "10002",
            key: "ENG-43",
            fields: { summary: "Linked issue summary", status: { name: "Open" } },
          },
        }],
      },
    },
    "2026-11-18T12:00:00.000Z",
  );
  const linkEvidence = intelligence.evidence.find((item) => item.sourceType === "jira_link");
  assert.ok(linkEvidence);
  assert.equal(linkEvidence.connector, "jira");
  assert.equal(linkEvidence.sourceIssueId, "10002");
  assert.equal(linkEvidence.status, "confirmed");
  assert.equal(linkEvidence.sourceUrl, "https://tenant-a.atlassian.net/browse/ENG-43");
  assert.equal(intelligence.graph.edges.length, 1);
});

test("jira resolver rejects caller-controlled tenant and site fields", async () => {
  let calls = 0;
  const reader = {
    getIssue: async () => {
      calls += 1;
      throw new Error("must not call");
    },
  };
  for (const payload of [
    { issueKey: "ENG-42", siteUrl: "https://evil.example" },
    { issueKey: "ENG-42", cloudId: "tenant-b", accountId: "account-b" },
  ]) {
    const result = await handleJiraIssueIntelligence(
      payload,
      { cloudId: "tenant-a", accountId: "account-a" },
      reader,
    );
    assert.equal(result.status, "invalid");
  }
  assert.equal(calls, 0);
});

test("jira resolver rejects invalid tenant and account identities", async () => {
  const reader = { getIssue: async () => { throw new Error("must not call"); } };
  const invalidContexts = [
    { cloudId: "", accountId: "account-a" },
    { cloudId: "   ", accountId: "account-a" },
    { cloudId: "tenant-a", accountId: "" },
    { cloudId: "tenant-a", accountId: "   " },
  ];

  for (const context of invalidContexts) {
    const result = await handleJiraIssueIntelligence(
      { issueKey: "ENG-42" },
      context,
      reader,
    );
    assert.equal(result.status, "forbidden");
  }
});

test("evidence source URL is derived from validated Jira API self URL", async () => {
  const reader = {
    getIssue: async () => ({
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10001",
      fields: { summary: "Evidence integrity", labels: [], issuelinks: [] },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    reader,
  );

  assert.equal(result.status, "success");
  if (!("artifact" in result) || !("evidence" in result)) {
    assert.fail("Expected successful Jira intelligence");
  }
  assert.equal(result.artifact.sourceUrl, "https://tenant-a.atlassian.net/browse/ENG-42");
  assert.equal(result.evidence[0].sourceUrl, "https://tenant-a.atlassian.net/browse/ENG-42");
});

test("Forge product proxy Jira self URLs validate and derive canonical site evidence", () => {
  const issue = parseJiraIssuePayload({
    id: "32200",
    key: "CLSD-1",
    self: "https://api.atlassian.com/ex/jira/0f661a00-5d34-4939-ae6b-17492d055c36/rest/api/3/issue/32200",
    fields: {
      summary: "Live proxy issue",
      labels: [],
      issuelinks: [],
      project: { id: "10019", key: "CLSD", name: "Commercial Legal Service Desk" },
      issuetype: { id: "10031", name: "Questions for legal" },
      status: { id: "10000", name: "To Do" },
    },
  });
  assert.equal(issue.id, "32200");
  const intelligence = buildJiraIssueIntelligence(
    "tenant-a",
    "account-a",
    issue,
    "2026-12-21T20:40:00.000Z",
    "https://one-atlas-e7f2n.atlassian.net",
  );
  assert.equal(intelligence.artifact.sourceUrl, "https://one-atlas-e7f2n.atlassian.net/browse/CLSD-1");
});

test("live Jira issue shape validates against the domain contract", () => {
  const issue = parseJiraIssuePayload({
    id: "32200",
    key: "CLSD-1",
    self: "https://one-atlas-e7f2n.atlassian.net/rest/api/3/issue/32200",
    fields: {
      summary: "question on sanctions for lmno",
      description: { type: "doc", version: 1, content: [] },
      project: { id: "10019", key: "CLSD", name: "Commercial Legal Service Desk" },
      issuetype: { id: "10031", name: "Questions for legal" },
      priority: { id: "3", name: "Medium" },
      status: { id: "10000", name: "To Do" },
      assignee: {
        accountId: "712020:f1e26c5a-ff19-48c1-b14b-22563954dea5",
        displayName: "Srijon Dey",
      },
      labels: [],
      issuelinks: [],
      updated: "2026-12-20T05:43:31.043-0500",
      created: "2023-03-14T11:59:18.529-0400",
      duedate: null,
    },
  });
  assert.equal(issue.key, "CLSD-1");
  assert.equal(issue.id, "32200");
  const intelligence = buildJiraIssueIntelligence(
    "tenant-a",
    "account-a",
    issue,
    "2026-12-21T20:40:00.000Z",
    "https://one-atlas-e7f2n.atlassian.net",
  );
  assert.equal(intelligence.artifact.updatedAt, "2026-12-20T10:43:31.043Z");
});

test("trusted Jira origin construction rejects untrusted direct domain input", () => {
  assert.throws(() => buildJiraIssueIntelligence(
    "tenant-a",
    "account-a",
    {
      id: "10001",
      key: "ENG-42",
      self: "https://evil.example/rest/api/3/issue/10001",
      fields: { summary: "Malicious", labels: [], issuelinks: [] },
    },
    "2026-11-18T12:00:00.000Z",
  ), /Trusted Jira source URL/);
});

test("malicious Jira API self URLs are rejected by Zod", () => {
  const invalidUrls = [
    "https://atlassian.net/rest/api/3/issue/10001",
    "https://jira.com/rest/api/3/issue/10001",
    "https://tenant-a.atlassian.net./rest/api/3/issue/10001",
    "http://tenant-a.atlassian.net/rest/api/3/issue/10001",
    "https://tenant-a.atlassian.net.evil.example/rest/api/3/issue/10001",
    "https://tenant-a.atlassian.net@evil.example/rest/api/3/issue/10001",
    "https://tenant-a.atlassian.net:8443/rest/api/3/issue/10001",
    "not-a-url",
  ];
  for (const self of invalidUrls) {
    assert.throws(
      () => parseJiraIssuePayload({
        id: "10001",
        key: "ENG-42",
        self,
        fields: null,
      }),
      JiraConnectorError,
    );
  }
});

test("Jira self URL must match returned issue ID", () => {
  assert.throws(
    () => parseJiraIssuePayload({
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/99999",
      fields: {},
    }),
    JiraConnectorError,
  );
});

test("malformed linked issue keys are rejected", () => {
  assert.throws(
    () => parseJiraIssuePayload({
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10001",
      fields: {
        summary: "Main issue",
        issuelinks: [{
          id: "1",
          type: { name: "Blocks", outward: "blocks", inward: "is blocked by" },
          outwardIssue: {
            id: "10002",
            key: "javascript:alert(1)",
            fields: { summary: "Linked issue" },
          },
        }],
      },
    }),
    JiraConnectorError,
  );
});

test("resolver tenant site context must match Jira self origin", async () => {
  const reader = {
    getIssue: async () => ({
      id: "10001",
      key: "ENG-42",
      self: "https://tenant-b.atlassian.net/rest/api/3/issue/10001",
      fields: { summary: "Wrong tenant issue", labels: [], issuelinks: [] },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    {
      cloudId: "tenant-a",
      accountId: "account-a",
      siteUrl: "https://tenant-a.atlassian.net",
    },
    reader,
  );
  assert.equal(result.status, "error");
  assert.equal(result.code, "ISSUE_CONTEXT_MISMATCH");
});

test("jira resolver behavior rejects missing authorization and malformed input", async () => {
  const reader = { getIssue: async () => { throw new Error("must not call"); } };
  const unauthorized = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    undefined,
    reader,
  );
  assert.equal(unauthorized.status, "forbidden");

  const malformed = await handleJiraIssueIntelligence(
    { issueKey: "not-an-issue" },
    { cloudId: "tenant-a", accountId: "account-a" },
    reader,
  );
  assert.equal(malformed.status, "invalid");
});

test("jira resolver behavior maps permission denial and rate limits", async () => {
  const forbiddenReader = {
    getIssue: async () => { throw new JiraConnectorError("Denied", "forbidden", 403); },
  };
  const forbidden = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    forbiddenReader,
  );
  assert.equal(forbidden.status, "forbidden");

  const limitedReader = {
    getIssue: async () => { throw new JiraConnectorError("Limited", "rate_limited", 429); },
  };
  const limited = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    limitedReader,
  );
  assert.equal(limited.status, "rate_limited");
});

test("malformed Jira issue payload is rejected by Zod", () => {
  assert.throws(
    () => parseJiraIssuePayload({ id: "10001", key: "ENG-42", fields: null }),
    JiraConnectorError,
  );
});

test("jira issue resolver rejects issue-context mismatch", async () => {
  const mismatchReader = {
    getIssue: async () => ({
      id: "10002",
      key: "ENG-99",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10002",
      fields: {
        summary: "Different issue",
        labels: [],
        issuelinks: [],
      },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    mismatchReader,
  );
  assert.equal(result.status, "error");
  assert.equal(result.code, "ISSUE_CONTEXT_MISMATCH");
});

test("jira issue resolver rejects mismatched Forge issue ID", async () => {
  const mismatchReader = {
    getIssue: async () => ({
      id: "10002",
      key: "ENG-42",
      self: "https://tenant-a.atlassian.net/rest/api/3/issue/10002",
      fields: {
        summary: "Different Jira issue",
        labels: [],
        issuelinks: [],
      },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", issueId: "10001" },
    { cloudId: "tenant-a", accountId: "account-a" },
    mismatchReader,
  );
  assert.equal(result.status, "error");
  assert.equal(result.code, "ISSUE_CONTEXT_MISMATCH");
});

test("jira request timeout bounds attempts and exhausts bounded retries", async () => {
  let calls = 0;
  await assert.rejects(
    jiraRequest(() => {
      calls += 1;
      return new Promise(() => {});
    }, { timeoutMs: 5, attempts: 2, retryDelayMs: 1 }),
    JiraConnectorError,
  );
  assert.equal(calls, 2);
});

test("jira request retries transient 5xx responses and stops after exhaustion", async () => {
  let calls = 0;
  const response = await jiraRequest(async () => {
    calls += 1;
    return { status: 503, ok: false, json: async () => ({}) };
  }, { timeoutMs: 100, attempts: 2, retryDelayMs: 1 });
  assert.equal(response.status, 503);
  assert.equal(calls, 2);
});

test("jira request does not retry permanent or 429 responses", async () => {
  for (const status of [400, 401, 403, 404, 429]) {
    let calls = 0;
    const response = await jiraRequest(async () => {
      calls += 1;
      return { status, ok: false, json: async () => ({}) };
    }, { timeoutMs: 100, attempts: 3, retryDelayMs: 1 });
    assert.equal(response.status, status);
    assert.equal(calls, 1);
  }
});

test("jira request retries network failures and exhausts retries safely", async () => {
  let calls = 0;
  await assert.rejects(
    jiraRequest(async () => {
      calls += 1;
      throw new Error("network unavailable");
    }, { timeoutMs: 100, attempts: 2, retryDelayMs: 1 }),
    JiraConnectorError,
  );
  assert.equal(calls, 2);
});

test("jira resolver maps API failures and invalid response codes safely", async () => {
  const failureReader = {
    getIssue: async () => { throw new JiraConnectorError("Jira unavailable", "bad_gateway", 503); },
  };
  const failure = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    failureReader,
  );
  assert.equal(failure.status, "error");
  assert.equal(failure.code, "bad_gateway");

  const malformedReader = {
    getIssue: async () => { throw new JiraConnectorError("Malformed Jira payload", "invalid_response", 502); },
  };
  const malformed = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42" },
    { cloudId: "tenant-a", accountId: "account-a" },
    malformedReader,
  );
  assert.equal(malformed.status, "error");
  assert.equal(malformed.code, "invalid_response");
});
