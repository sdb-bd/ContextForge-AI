export type JiraPanelLoadState =
  | { kind: "loading"; message: string }
  | { kind: "empty"; message: string }
  | { kind: "forbidden"; message: string }
  | { kind: "rate_limited"; message: string }
  | { kind: "error"; message: string }
  | { kind: "partial"; message: string }
  | { kind: "success"; message: string };

export function extractJiraIssueContext(context: unknown): { issueKey: string; issueId?: string } | null {
  if (!context || typeof context !== "object") return null;
  const root = context as Record<string, unknown>;
  const extension = root.extension;
  if (!extension || typeof extension !== "object") return null;
  const ext = extension as Record<string, unknown>;
  const jira = ext.jira && typeof ext.jira === "object" ? ext.jira as Record<string, unknown> : {};
  const issue = ext.issue && typeof ext.issue === "object" ? ext.issue as Record<string, unknown> : {};
  const issueContext = ext.issueContext && typeof ext.issueContext === "object"
    ? ext.issueContext as Record<string, unknown>
    : {};

  const issueKey = [
    ext.issueKey,
    jira.issueKey,
    issueContext.issueKey,
    issue.key,
  ].find((value): value is string =>
    typeof value === "string" && /^[A-Z][A-Z0-9_]*-\d+$/.test(value),
  );
  if (!issueKey) return null;

  const issueIdValue = [
    ext.issueId,
    jira.issueId,
    issueContext.issueId,
    issue.id,
  ].find((value): value is string | number =>
    typeof value === "string" ? /^\d+$/.test(value) : typeof value === "number",
  );
  const issueId = issueIdValue === undefined ? undefined : String(issueIdValue);
  return issueId ? { issueKey, issueId } : { issueKey };
}

export function initialJiraPanelState(): JiraPanelLoadState {
  return { kind: "loading", message: "Loading Jira issue context..." };
}

export function successfulJiraPanelState(missingCount: number): JiraPanelLoadState {
  if (missingCount > 0) {
    return { kind: "partial", message: `Partial evidence · ${missingCount} context field(s) missing` };
  }
  return { kind: "success", message: "Evidence-based analysis complete" };
}

export function normalizeEvidenceProvenance(
  sourceType?: string,
  status?: string,
): { sourceType: "unknown" | "jira_issue" | "jira_link" | "local_fixture" | "derived" | "inferred"; status: "unverified" | "confirmed" | "partial" | "missing" } {
  const allowedSourceTypes = new Set(["jira_issue", "jira_link", "local_fixture", "derived", "inferred", "unknown"]);
  const allowedStatuses = new Set(["confirmed", "partial", "missing", "unverified"]);
  const normalizedStatus = allowedStatuses.has(status ?? "") ? status as "unverified" | "confirmed" | "partial" | "missing" : "unverified";
  const normalizedSourceType = allowedSourceTypes.has(sourceType ?? "") ? sourceType as "unknown" | "jira_issue" | "jira_link" | "local_fixture" | "derived" | "inferred" : "unknown";
  return {
    sourceType: normalizedSourceType,
    status: (
      normalizedSourceType === "unknown" ||
      ["derived", "inferred", "local_fixture"].includes(normalizedSourceType)
    ) && normalizedStatus === "confirmed"
      ? "unverified"
      : normalizedStatus,
  };
}

export function classifyJiraResolverResponse(value: unknown): JiraPanelLoadState | null {
  if (!value || typeof value !== "object") {
    return { kind: "error", message: "Jira issue intelligence could not be generated." };
  }
  const response = value as { status?: string; message?: string };
  if (response.status === "success") return null;
  if (response.status === "forbidden") {
    return { kind: "forbidden", message: response.message ?? "Jira access is forbidden." };
  }
  if (response.status === "rate_limited") {
    return { kind: "rate_limited", message: response.message ?? "Jira rate limit reached." };
  }
  if (response.status === "not_found" || response.status === "invalid") {
    return { kind: "empty", message: response.message ?? "No Jira issue context is available." };
  }
  return {
    kind: "error",
    message: response.message ?? "Jira issue intelligence could not be generated.",
  };
}
