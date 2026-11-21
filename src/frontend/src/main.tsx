import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke, view } from "@forge/bridge";
import { ReactFlow, Background, Controls, MiniMap, type Node, type Edge } from "@xyflow/react";
import { z } from "zod";
import "@xyflow/react/dist/style.css";
import "./styles.css";

interface Artifact {
  id: string;
  kind: string;
  title: string;
  source: string;
}

function isTrustedAtlassianHttpsUrl(value: string): boolean {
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
    if (hostname.endsWith(".atlassian.net")) return hostname.length > ".atlassian.net".length;
    if (hostname.endsWith(".jira.com")) return hostname.length > ".jira.com".length;
    return false;
  } catch {
    return false;
  }
}

const IssueContextSchema = z.object({
  issueKey: z.string().regex(/^[A-Z][A-Z0-9_]*-\d+$/),
  issueId: z.string().regex(/^\d+$/).optional(),
});

interface EvidenceRecord {
  artifactId: string;
  observedAt: string;
  connector: "jira";
  sourceUrl?: string;
  retrievedBy?: string;
}

interface IntelligenceResult {
  status: "success";
  artifact: Artifact & { sourceUrl?: string; metadata: Record<string, unknown>; updatedAt?: string };
  evidence: EvidenceRecord[];
  graph: { nodes: Array<Record<string, unknown>>; edges: unknown[] };
  completeness: { score: number; missing: string[] };
  risk: Array<{ code: string; severity: "low" | "medium" | "high"; summary: string; evidenceArtifactIds: string[] }>;
  impact: { dependencies: string[]; impacted: string[] };
  releaseReadiness: { status: "ready" | "blocked"; blockerCount: number };
}

const IntelligenceResponseSchema = z.object({
  status: z.literal("success"),
  artifact: z.object({
    id: z.string(),
    tenantId: z.string(),
    kind: z.literal("issue"),
    title: z.string(),
    source: z.literal("jira"),
    sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl).optional(),
    updatedAt: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).default({}),
  }),
  evidence: z.array(z.object({
    artifactId: z.string(),
    observedAt: z.string(),
    connector: z.literal("jira"),
    sourceUrl: z.string().url().refine(isTrustedAtlassianHttpsUrl).optional(),
    retrievedBy: z.string().optional(),
  })),
  graph: z.object({ nodes: z.array(z.record(z.string(), z.unknown())), edges: z.array(z.unknown()) }),
  completeness: z.object({ score: z.number(), missing: z.array(z.string()) }),
  risk: z.array(z.object({
    code: z.string(),
    severity: z.enum(["low", "medium", "high"]),
    summary: z.string(),
    evidenceArtifactIds: z.array(z.string()),
  })),
  impact: z.object({ dependencies: z.array(z.string()), impacted: z.array(z.string()) }),
  releaseReadiness: z.object({ status: z.enum(["ready", "blocked"]), blockerCount: z.number() }),
});

type LoadState =
  | { kind: "loading"; message: string }
  | { kind: "empty"; message: string }
  | { kind: "forbidden"; message: string }
  | { kind: "rate_limited"; message: string }
  | { kind: "error"; message: string }
  | { kind: "success"; message: string };

function App() {
  const [issueContext, setIssueContext] = useState<z.infer<typeof IssueContextSchema> | null>(null);
  const [result, setResult] = useState<IntelligenceResult | null>(null);
  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading", message: "Loading Jira issue context..." });

  async function loadIssueIntelligence(issueContextValue: z.infer<typeof IssueContextSchema>) {
    setLoadState({ kind: "loading", message: "Retrieving Jira issue and building evidence..." });
    setResult(null);
    try {
      const parsedIssueContext = IssueContextSchema.parse(issueContextValue);
      const payload = {
        issueKey: parsedIssueContext.issueKey,
        issueId: parsedIssueContext.issueId,
      };
      const response = await invoke<IntelligenceResult | { status: string; code: string; message: string }>(
        "getJiraIssueIntelligence",
        payload,
      );
      const value = "body" in response ? response.body : response;
      if (value.status === "success") {
        const parsed = IntelligenceResponseSchema.safeParse(value);
        if (!parsed.success) {
          setLoadState({ kind: "error", message: "The Jira issue response failed validation." });
          return;
        }
        setResult(parsed.data as unknown as IntelligenceResult);
        setLoadState({ kind: "success", message: "Evidence-based analysis complete" });
      } else if (value.status === "forbidden") {
        setLoadState({ kind: "forbidden", message: value.message });
      } else if (value.status === "rate_limited") {
        setLoadState({ kind: "rate_limited", message: value.message });
      } else if (value.status === "not_found") {
        setLoadState({ kind: "empty", message: value.message });
      } else if (value.status === "invalid") {
        setLoadState({ kind: "empty", message: value.message });
      } else {
        setLoadState({
          kind: "error",
          message: "message" in value ? value.message : "Jira issue intelligence could not be generated.",
        });
      }
    } catch (error) {
      setLoadState({
        kind: "error",
        message: error instanceof Error ? error.message : "Jira issue intelligence could not be generated.",
      });
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const context = await view.getContext();
        const jira = context.extension?.jira as { issueKey?: string; issueId?: string | number } | undefined;
        const rawIssueKey = jira?.issueKey ?? (context.extension?.issueKey as string | undefined);
        const rawIssueId = jira?.issueId ?? (context.extension?.issueId as string | undefined);
        const parsed = IssueContextSchema.safeParse({
          issueKey: rawIssueKey,
          issueId: rawIssueId ? String(rawIssueId) : undefined,
        });
        if (!parsed.success) {
          if (!cancelled) setLoadState({ kind: "empty", message: "Open this panel from a Jira issue to begin." });
          return;
        }
        if (!cancelled) {
          setIssueContext(parsed.data);
          await loadIssueIntelligence(parsed.data);
        }
      } catch {
        if (!cancelled) setLoadState({ kind: "error", message: "Jira issue context could not be loaded." });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const nodes: Node[] = result?.graph.nodes.map((node, index) => ({
    id: String(node.id),
    position: { x: (index % 4) * 220, y: Math.floor(index / 4) * 150 },
    data: { label: `${String(node.source ?? "jira")}: ${String(node.title ?? node.id)}` },
  })) ?? [];
  const edges: Edge[] = result?.graph.edges.map((edge) => {
    const value = edge as { id: string; source: string; target: string; kind?: string };
    return { id: value.id, source: value.source, target: value.target, label: value.kind };
  }) ?? [];

  return (
    <main>
      <header>
        <div>
          <p className="eyebrow">Engineering Decision Intelligence</p>
          <h1>ContextForge AI</h1>
        </div>
        <span className={`status ${loadState.kind}`}>{loadState.message}</span>
      </header>
      {issueContext && (
        <section className="search">
          <label>Jira issue</label>
          <div>
            <strong>{issueContext.issueKey}</strong>
            <button type="button" disabled={loadState.kind === "loading"} onClick={() => void loadIssueIntelligence(issueContext)}>
              {loadState.kind === "loading" ? "Analyzing..." : "Refresh"}
            </button>
          </div>
        </section>
      )}
      <section className="workspace">
        <aside>
          <h2>Issue intelligence</h2>
          {loadState.kind !== "success" && <p className={`state ${loadState.kind}`}>{loadState.message}</p>}
          {result && (
            <ul>
              <li>
                <strong>{result.artifact.title}</strong>
                <small>{result.artifact.metadata.status ? String(result.artifact.metadata.status) : "Status unavailable"} · {result.artifact.id}</small>
                {result.artifact.sourceUrl && <a href={result.artifact.sourceUrl} target="_blank" rel="noreferrer">Open Jira issue</a>}
              </li>
              <li><strong>Context completeness</strong><small>{result.completeness.score}% · Missing: {result.completeness.missing.join(", ") || "none"}</small></li>
              <li><strong>Release readiness</strong><small>{result.releaseReadiness.status} · {result.releaseReadiness.blockerCount} high-severity blocker(s)</small></li>
              <li><strong>Impact</strong><small>{result.impact.dependencies.length} dependencies · {result.impact.impacted.length} impacted</small></li>
            </ul>
          )}
          {result && result.risk.length > 0 && (
            <>
              <h2>Findings</h2>
              <ul>
                {result.risk.map((finding) => (
                  <li key={finding.code}>
                    <strong>{finding.severity.toUpperCase()} · {finding.code}</strong>
                    <small>{finding.summary}</small>
                    <small>Evidence: {finding.evidenceArtifactIds.join(", ")}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
        <div className="graph" aria-label="Engineering Context Graph">
          {loadState.kind === "loading" && <div className="overlay">Retrieving evidence...</div>}
          <ReactFlow nodes={nodes} edges={edges} fitView>
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
