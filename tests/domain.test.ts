import assert from "node:assert/strict";
import test from "node:test";
import { ArtifactSchema } from "../src/domain/contracts";
import { ContextGraph } from "../src/domain/contextGraph";
import { EvidenceEngine } from "../src/domain/evidence";
import { assessRisk, releaseReadiness } from "../src/domain/intelligence";
import { buildJiraIssueIntelligence } from "../src/domain/jiraIssueIntelligence";
import { handleJiraIssueIntelligence } from "../src/backend/services/jiraIssueIntelligence";
import { JiraConnectorError } from "../src/backend/connectors/jira";
import { parseJiraIssuePayload } from "../src/backend/connectors/jira";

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

test("evidence summary counts only linked evidence", () => {
  const evidence = new EvidenceEngine();
  evidence.add("jira:ENG-1", {
    artifactId: "jira:ENG-1",
    connector: "jira",
    observedAt: "2026-11-18T12:00:00.000Z",
  });
  assert.equal(evidence.provenanceCount("jira:ENG-1"), 1);
  assert.equal(evidence.provenanceCount("jira:ENG-2"), 0);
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
    "https://tenant-a.atlassian.net",
  );
  assert.equal(intelligence.artifact.id, "jira:ENG-42");
  assert.equal(intelligence.evidence[0].connector, "jira");
  assert.match(intelligence.evidence[0].retrievedBy ?? "", /^sha256:[a-f0-9]{64}$/);
  assert.doesNotMatch(intelligence.evidence[0].retrievedBy ?? "", /account-a/);
  assert.equal(intelligence.completeness.score, 83);
  assert.equal(intelligence.releaseReadiness.status, "ready");
});

test("jira resolver behavior rejects missing authorization and malformed input", async () => {
  const reader = { getIssue: async () => { throw new Error("must not call"); } };
  const unauthorized = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
    undefined,
    reader,
  );
  assert.equal(unauthorized.status, "forbidden");

  const malformed = await handleJiraIssueIntelligence(
    { issueKey: "not-an-issue", siteUrl: "https://tenant-a.atlassian.net" },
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
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
    { cloudId: "tenant-a", accountId: "account-a" },
    forbiddenReader,
  );
  assert.equal(forbidden.status, "forbidden");

  const limitedReader = {
    getIssue: async () => { throw new JiraConnectorError("Limited", "rate_limited", 429); },
  };
  const limited = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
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
      fields: {
        summary: "Different issue",
        labels: [],
        issuelinks: [],
      },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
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
      fields: {
        summary: "Different Jira issue",
        labels: [],
        issuelinks: [],
      },
    }),
  };
  const result = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", issueId: "10001", siteUrl: "https://tenant-a.atlassian.net" },
    { cloudId: "tenant-a", accountId: "account-a" },
    mismatchReader,
  );
  assert.equal(result.status, "error");
  assert.equal(result.code, "ISSUE_CONTEXT_MISMATCH");
});

test("jira resolver maps API failures and invalid response codes safely", async () => {
  const failureReader = {
    getIssue: async () => { throw new JiraConnectorError("Jira unavailable", "bad_gateway", 503); },
  };
  const failure = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
    { cloudId: "tenant-a", accountId: "account-a" },
    failureReader,
  );
  assert.equal(failure.status, "error");
  assert.equal(failure.code, "bad_gateway");

  const malformedReader = {
    getIssue: async () => { throw new JiraConnectorError("Malformed Jira payload", "invalid_response", 502); },
  };
  const malformed = await handleJiraIssueIntelligence(
    { issueKey: "ENG-42", siteUrl: "https://tenant-a.atlassian.net" },
    { cloudId: "tenant-a", accountId: "account-a" },
    malformedReader,
  );
  assert.equal(malformed.status, "error");
  assert.equal(malformed.code, "invalid_response");
});
