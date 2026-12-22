import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyJiraResolverResponse,
  initialJiraPanelState,
  successfulJiraPanelState,
  normalizeEvidenceProvenance,
  extractJiraIssueContext,
} from "../src/frontend/src/state";
import { CallerEvidenceSchema, EvidenceSchema, TrustedJiraEvidenceSchema } from "../src/domain/contracts";

test("frontend extracts supported Jira issue context shapes", () => {
  for (const context of [
    { extension: { issueKey: "CLSD-1", issueId: "10001" } },
    { extension: { jira: { issueKey: "CLSD-1", issueId: "10001" } } },
    { extension: { issue: { key: "CLSD-1", id: "10001" } } },
    { extension: { issueContext: { issueKey: "CLSD-1", issueId: "10001" } } },
  ]) {
    assert.deepEqual(extractJiraIssueContext(context), {
      issueKey: "CLSD-1",
      issueId: "10001",
    });
  }
});

test("frontend rejects missing or malformed Jira issue context", () => {
  assert.equal(extractJiraIssueContext({ extension: {} }), null);
  assert.equal(extractJiraIssueContext({ extension: { issueKey: "../../CLSD-1" } }), null);
});

test("frontend starts in loading state", () => {
  assert.deepEqual(initialJiraPanelState(), {
    kind: "loading",
    message: "Loading Jira issue context...",
  });
});

test("frontend success response produces no fallback state", () => {
  assert.equal(classifyJiraResolverResponse({ status: "success" }), null);
  assert.equal(successfulJiraPanelState(0).kind, "success");
  assert.equal(successfulJiraPanelState(2).kind, "partial");
});

test("frontend maps forbidden and rate-limited states", () => {
  assert.equal(
    classifyJiraResolverResponse({ status: "forbidden", message: "Denied" })?.kind,
    "forbidden",
  );
  assert.equal(
    classifyJiraResolverResponse({ status: "rate_limited", message: "Limited" })?.kind,
    "rate_limited",
  );
});

test("frontend maps missing and invalid issue states to empty", () => {
  assert.equal(classifyJiraResolverResponse({ status: "not_found" })?.kind, "empty");
  assert.equal(classifyJiraResolverResponse({ status: "invalid" })?.kind, "empty");
});

test("frontend maps unknown and malformed responses to error", () => {
  assert.equal(classifyJiraResolverResponse({ status: "unexpected" })?.kind, "error");
  assert.equal(classifyJiraResolverResponse(null)?.kind, "error");
});

test("frontend omitted evidence becomes unknown and unverified", () => {
  assert.deepEqual(normalizeEvidenceProvenance(undefined, undefined), {
    sourceType: "unknown",
    status: "unverified",
  });
});

test("frontend evidence classification never upgrades partial or invalid values", () => {
  assert.deepEqual(normalizeEvidenceProvenance("derived", "partial"), {
    sourceType: "derived",
    status: "partial",
  });
  assert.deepEqual(normalizeEvidenceProvenance("bogus", "confirmed"), {
    sourceType: "unknown",
    status: "unverified",
  });
  assert.deepEqual(normalizeEvidenceProvenance("unknown", "confirmed"), {
    sourceType: "unknown",
    status: "unverified",
  });
  for (const sourceType of ["derived", "inferred", "local_fixture"]) {
    assert.deepEqual(normalizeEvidenceProvenance(sourceType, "confirmed"), {
      sourceType,
      status: "unverified",
    });
  }
});

test("frontend shared provenance rejects confirmed unknown, derived and inferred evidence", () => {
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
});

test("frontend shared provenance accepts trusted Jira evidence and caller partial evidence", () => {
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-42",
    sourceIssueId: "10001",
    sourceType: "jira_issue",
    status: "confirmed",
  }).success, true);
  assert.equal(CallerEvidenceSchema.safeParse({
    artifactId: "caller:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    connector: "jira",
    sourceType: "derived",
    status: "partial",
  }).success, true);
});

test("frontend rejects trusted Jira evidence with non-Jira connector or invalid provenance", () => {
  const base = {
    artifactId: "jira:ENG-42",
    observedAt: "2026-11-18T12:00:00.000Z",
    sourceUrl: "https://tenant-a.atlassian.net/browse/ENG-42",
    sourceIssueId: "10001",
  };
  for (const sourceType of ["jira_issue", "jira_link"]) {
    for (const connector of ["confluence", "bitbucket", "teamwork"]) {
      assert.equal(TrustedJiraEvidenceSchema.safeParse({
        ...base,
        connector,
        sourceType,
        status: "confirmed",
      }).success, false);
    }
  }
  for (const sourceType of ["local_fixture", "derived", "inferred", "unknown"]) {
    assert.equal(TrustedJiraEvidenceSchema.safeParse({
      ...base,
      connector: "jira",
      sourceType,
      status: "confirmed",
    }).success, false);
  }
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    connector: "jira",
    sourceType: "jira_issue",
    status: "confirmed",
    sourceIssueId: "",
  }).success, false);
  assert.equal(TrustedJiraEvidenceSchema.safeParse({
    ...base,
    connector: "jira",
    sourceType: "jira_issue",
    status: "confirmed",
    sourceUrl: "https://evil.example/browse/ENG-42",
  }).success, false);
});
