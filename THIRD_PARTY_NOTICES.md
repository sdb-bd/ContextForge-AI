# Third-Party Notices

ContextForge AI uses third-party open-source software as dependencies or build tools. This file provides direct dependency attribution for the repository distribution. It does not claim to enumerate every transitive package or its complete license text.

The package lockfile, package metadata, and installed package directories are the authoritative sources for exact resolved versions and package license text.

## Atlassian Forge packages

The following packages are provided under terms declared by their package metadata and installed `LICENSE.txt` files:

- `@forge/api` 8.5.0 — source: https://developer.atlassian.com/platform/forge/
- `@forge/bridge` 7.3.0 — source: https://developer.atlassian.com/platform/forge/custom-ui/
- `@forge/resolver` 2.0.2 — source: https://developer.atlassian.com/platform/forge/custom-ui/
- `@forge/cli` 15.1.0 — development and validation tool

Package-specific Atlassian license files must be preserved and reviewed for redistribution.

## MIT-licensed direct dependencies

- Zod 4.6.7 — https://github.com/colinhacks/zod
- Graphology 0.26.0 — https://github.com/graphology/graphology
- React Flow / XYFlow 13.0.2 — https://github.com/xyflow/xyflow
- React 18.3.1 — https://github.com/facebook/react
- React DOM 18.3.1 — https://github.com/facebook/react
- Vite 7.3.8 — https://github.com/vitejs/vite
- tsx 4.20.6
- ESLint 9.39.1

The MIT license permits use, modification, and redistribution subject to the license's copyright and permission notice requirements. Retain package-provided copyright and license notices in distributed source or package artifacts.

## Apache-2.0 direct dependency

- TypeScript 5.9.3 — https://github.com/microsoft/TypeScript

TypeScript package notices and the Apache 2.0 license should be retained as required by package metadata and redistribution terms.

## Project license

ContextForge AI source is distributed under the MIT License in `LICENSE`.

## Notice limitations

This document is a concise direct-dependency notice, not an exhaustive transitive-license report. It was prepared from repository package manifests and lockfile package metadata. The project does not claim that all nested package licenses have been exhaustively generated or verified.

Before commercial distribution, the full dependency tree in `package-lock.json` should be audited for:

- Installed license files and copyright notices.
- GPL, LGPL, or other conditionally compatible licenses.
- Bundled browser assets.
- Atlassian package license text.
- Transitive Apache, MIT, ISC, or BSD notice requirements.
