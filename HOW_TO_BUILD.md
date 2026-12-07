# How to Build Microsoft Agent 365 Node.js SDK

Use Node.js >=22.13.0 and **pnpm 10.20.0** (declared by `packageManager`). The published SDK runs on Node.js >=22.12.0; the workspace lint tools require 22.13.0 or later. TypeScript is a workspace dependency; no global installation is needed.

CI builds and tests on Node.js 22, 24, and 26. It also installs and loads the six packed SDKs on exactly Node.js 22.12.0 without workspace overrides.

## Install and develop

Run from the repository root:

```shell
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm lint
pnpm typecheck
```

`pnpm build` builds CJS and ESM output for six maintained packages:

- `@microsoft/agents-a365-runtime`
- `@microsoft/agents-a365-notifications`
- `@microsoft/agents-a365-tooling`
- `@microsoft/agents-a365-tooling-extensions-claude`
- `@microsoft/agents-a365-tooling-extensions-langchain`
- `@microsoft/agents-a365-tooling-extensions-openai`

Observability implementations, dedicated tests, and package builds are retired. Application telemetry belongs to the [Microsoft OpenTelemetry distro](docs/observability-migration.md); it is not installed into the remaining SDK packages.

For targeted development:

```shell
pnpm --filter @microsoft/agents-a365-runtime build
pnpm build:watch
pnpm test:watch
pnpm test:coverage
pnpm lint:fix
pnpm clean
```

`pnpm clean` removes workspace build output, not dependencies. Tests live centrally in `tests`; see [running tests](tests/RUNNING_TESTS.md). Dependency versions are maintained in pnpm catalogs, and `pnpm-lock.yaml` is the lockfile. Do not generate npm lockfiles.

## Pack verified artifacts

Use the **root script**, not the built-in `pnpm pack` command or wildcard workspace packing. Per-package `pack` scripts are intentionally absent so recursive script execution cannot start concurrent clean/build/release runs:

```shell
pnpm run pack
```

This creates a fresh `artifacts/packages-<unique-id>` directory, cleans and rebuilds maintained packages, copies license/changelog files, packs all six explicit workspaces, inspects their archives, and writes a SHA-256 `packages.json` receipt. It requires pnpm and rejects retired directories/dependencies/code, unresolved `catalog:`/`workspace:` dependency specifications, duplicate or missing packages, and missing entry points.

For **release artifacts**, first run `node setVersion.js` in write mode before building or packing. Neither `--dry-run` nor the build/pack commands apply versions. Local validation may retain placeholder versions; verify the intended release version in `packages.json` before publishing.

For a named output and independent inspection:

```shell
pnpm run pack artifacts/release-candidate
node packPackages.js --verify artifacts/release-candidate
```

The destination must not already exist. Reviewed stale generated output under retired package directories must be removed first. Never collect old `packages/*.tgz` or reuse cached tarballs as a release.

Samples are maintained in [Agent365-Samples](https://github.com/microsoft/Agent365-Samples), not this workspace. Install the exact verified tarball(s) needed by your sample; published workspace dependencies may also need corresponding local overrides in that application.

## Troubleshooting and releasing

For missing dependencies, restore with `pnpm install --frozen-lockfile`; for stale compilation output, run `pnpm clean` then `pnpm build`. Check Node and pnpm versions before changing configuration. Do not clear shared caches as a routine repair.

See [release instructions](HOW_TO_RELEASE.md) and the [owner-operated retirement checklist](HOW_TO_RELEASE.md#owner-operated-npm-retirement-checklist). Only authorized owners publish receipt-listed artifacts. Repository checks cannot stop external pipelines or old branches from releasing retired packages.

## Resources

- [README](README.md)
- [Architecture](docs/design.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
