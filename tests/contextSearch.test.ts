import assert from "node:assert/strict";
import test from "node:test";
import {
  Phase1SourceSchema,
  searchContext,
  type SearchAdapter,
} from "../src/backend/services/contextSearch";
import type { Artifact } from "../src/domain/contracts";

function artifact(id: string): Artifact {
  return {
    id,
    tenantId: "tenant-a",
    kind: "issue",
    title: id,
    source: "jira",
    metadata: {},
  };
}

function connectorSpy(called: string[]): SearchAdapter {
  return {
    search: async (query, tenantId, accountId) => {
      called.push(`${query}|${tenantId}|${accountId}`);
      return [artifact("jira:ENG-1")];
    },
  };
}

test("default context search invokes Jira only", async () => {
  const called: string[] = [];
  const results = await searchContext(
    { query: "release readiness" },
    "tenant-a",
    "account-a",
    { jira: connectorSpy(called) },
  );

  assert.deepEqual(called, ["release readiness|tenant-a|account-a"]);
  assert.deepEqual(results.map((item) => item.id), ["jira:ENG-1"]);
  assert.equal(Phase1SourceSchema.safeParse("jira").success, true);
});

test("explicit Jira search returns Jira artifacts", async () => {
  const called: string[] = [];
  const results = await searchContext(
    { query: "project = ENG", sources: ["jira"] },
    "tenant-a",
    "account-a",
    { jira: connectorSpy(called) },
  );

  assert.deepEqual(called, ["project = ENG|tenant-a|account-a"]);
  assert.deepEqual(results, [artifact("jira:ENG-1")]);
});

for (const source of ["confluence", "bitbucket"]) {
  test(`context search rejects ${source} before invoking a connector`, async () => {
    let connectorCalls = 0;
    await assert.rejects(
      searchContext(
        { query: "release readiness", sources: [source] },
        "tenant-a",
        "account-a",
        { jira: { search: async () => { connectorCalls += 1; return []; } } },
      ),
      /sources/,
    );

    assert.equal(connectorCalls, 0);
    assert.equal(Phase1SourceSchema.safeParse(source).success, false);
  });
}

test("unsupported sources are rejected before any selected connector runs", async () => {
  let connectorCalls = 0;
  await assert.rejects(
    searchContext(
      { query: "release readiness", sources: ["jira", "bitbucket"] },
      "tenant-a",
      "account-a",
      { jira: { search: async () => { connectorCalls += 1; return []; } } },
    ),
    /sources/,
  );

  assert.equal(connectorCalls, 0);
});
