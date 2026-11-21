# Dependency and License Inventory

License fields below are package-manager metadata or repository declarations observed during the audit. Package LICENSE.txt files control Atlassian package terms and should be reviewed with the package versions in `package-lock.json` before commercial distribution.

See `THIRD_PARTY_NOTICES.md` for a concise direct-dependency attribution summary. It is not a complete transitive-license report.

| Package | Version | Declared license | Commercial-use note |
|---|---:|---|---|
| `@forge/api` | 8.5.0 | `SEE LICENSE IN LICENSE.txt` | Atlassian package terms; review distributed license text. |
| `@forge/bridge` | 7.3.0 | `SEE LICENSE IN LICENSE.txt` | Atlassian package terms; review distributed license text. |
| `@forge/resolver` | 2.0.2 | `SEE LICENSE IN LICENSE.txt` | Atlassian package terms; review distributed license text. |
| `@xyflow/react` | 13.0.2 | MIT | Permissive; preserve notices. |
| `graphology` | 0.26.0 | MIT | Permissive; preserve notices. |
| `zod` | 4.6.7 | MIT | Permissive; preserve notices. |
| `react` | 18.3.1 | MIT | Permissive; aligned with Atlassian peer dependencies. |
| `react-dom` | 18.3.1 | MIT | Permissive; aligned with Atlassian peer dependencies. |
| `vite` | 7.3.8 | MIT | Development/build tool. |
| `typescript` | 5.9.3 | Apache-2.0 | Preserve Apache notices as applicable. |
| `tsx` | 4.20.6 | MIT | Development/test tool. |
| `eslint` | 9.39.1 | MIT | Development tool. |

## Dependency-risk notes

Current evidence:

- Full `npm audit --json`: 32 findings — 3 low, 19 moderate, 10 high, 0 critical.
- `npm audit --omit=dev`: 0 vulnerabilities.
- The findings are predominantly nested in development dependencies used by the Forge CLI/toolchain.
- Forced remediation and incompatible Forge CLI/API/Bridge downgrades were rejected.
- Existing overrides for `glob`, `minimatch`, and `prosemirror-view` remain unchanged.

The development/toolchain risk is **temporary and conditional — NOT RESOLVED**. It is not evidence that the development toolchain is vulnerability-free. Re-audit after compatible Forge toolchain updates and do not use `npm audit fix --force`.

Recommended controls: avoid exposing Forge CLI development servers/tunnels to untrusted networks, use least-privilege ephemeral CI environments, keep secrets out of temporary tooling directories, retain pinned dependencies and reviewed lockfiles, and re-audit before toolchain upgrades.
