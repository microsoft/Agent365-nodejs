# How to Create an Official Release

This guide describes the process for creating an official release of the Microsoft Agent 365 SDK for Node.js using our semantic versioning system powered by Nerdbank.GitVersioning.

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Release Types](#release-types)
- [Release Process](#release-process)
- [Repository Release Safeguards](#repository-release-safeguards)
- [Owner-Operated npm Retirement Checklist](#owner-operated-npm-retirement-checklist)
- [Post-Release Tasks](#post-release-tasks)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before creating a release, ensure you have:

- ✅ Write access to the repository
- ✅ All features/fixes for the release merged to `main`
- ✅ All CI/CD checks passing on `main`
- ✅ Release notes prepared
- ✅ Git configured with your credentials
- ✅ NPM publishing credentials (if publishing to NPM)

---

## Release Types

### 🔴 Major Release (Breaking Changes)
**Example**: `1.0.0` → `2.0.0`

Use when:
- Breaking API changes
- Removing deprecated features
- Major architecture changes
- Incompatible with previous versions

### 🟡 Minor Release (New Features)
**Example**: `1.0.0` → `1.1.0`

Use when:
- Adding new features (backwards compatible)
- Deprecating features (but not removing)
- Significant enhancements
- New capabilities

### 🟢 Patch Release (Bug Fixes)
**Example**: `1.0.0` → `1.0.1`

Use when:
- Bug fixes
- Security patches
- Documentation updates
- Performance improvements (minor)

---

## Release Process

### Step 1: Update Version Configuration

For a stable release, set `"version"` to the exact version without a preview suffix (for example, `"3.0.0"`). Use `-preview.{height}` only for prereleases.

**For Major Release (e.g., 1.x.x → 2.0.0):**
```bash
# Edit version.json
# Change: "version": "1.x.x-preview.{height}"
# To:     "version": "2.0.0"
```

**For Minor Release (e.g., 1.0.x → 1.1.0):**
```bash
# Edit version.json
# Change: "version": "1.0.x-preview.{height}"
# To:     "version": "1.1.0"
```

**For Patch Release (e.g., 1.0.0 → 1.0.1):**
```bash
# Edit version.json
# Change: "version": "1.0.0-preview.{height}"
# To:     "version": "1.0.1"
```

**Example `version.json` for version 1.1.0:**
```json
{
  "$schema": "https://raw.githubusercontent.com/dotnet/Nerdbank.GitVersioning/main/src/NerdBank.GitVersioning/version.schema.json",
  "version": "1.1.0",
  "publicReleaseRefSpec": [
    "^refs/heads/main$",
    "^refs/heads/master$",
    "^refs/heads/release/v\\d+\\.\\d+",
    "^refs/tags/v\\d+\\.\\d+"
  ],
  "cloudBuild": {
    "buildNumber": {
      "enabled": true
    }
  }
}
```

Update `CHANGELOG.md` for the target version before committing or tagging the release.
Document breaking changes and migration guidance, preserve historical entries, and replace
`Unreleased` with the release date when finalizing release notes. The guarded pack path
copies this file into every npm tarball, so post-publish edits cannot update shipped notes.

### Step 2: Commit Version and Changelog

```bash
# Commit the version configuration and release notes together
git add version.json CHANGELOG.md
git commit -m "Bump version to 1.1.0 and document release changes"
git push origin main
```

### Step 3: Create Release Branch

```bash
# Create a release branch following the naming convention
git checkout -b release/v1.1

# Push the release branch
git push origin release/v1.1
```

**Branch Naming Convention:**
- Use format: `release/v{MAJOR}.{MINOR}`
- Examples: `release/v1.0`, `release/v1.1`, `release/v2.0`
- Do NOT include patch version in branch name

### Step 4: Create Release Tag

```bash
# Create an annotated tag with the full version
git tag -a v1.1.0 -m "Release version 1.1.0"

# Push the tag
git push origin v1.1.0
```

**Tag Naming Convention:**
- Use format: `v{MAJOR}.{MINOR}.{PATCH}`
- Examples: `v1.0.0`, `v1.1.0`, `v2.0.0`
- Always include the `v` prefix

### Step 5: Verify Version Generation

Verify that the tag points to the commit with the stable `version.json`. A matching release branch or tag does not strip an explicit `-preview.{height}` suffix.

```bash
# Clone fresh to test
git clone https://github.com/microsoft/Agent365-nodejs.git test-release
cd test-release
git checkout v1.1.0

# Install and check version (dry-run mode)
pnpm install --frozen-lockfile
node setVersion.js --dry-run

# Expected output:
# 📦 Calculated version: 1.1.0
# ⏭️  Skipped updating root package.json (dry-run mode)
```

### Step 6: Build and Test Release

```bash
# On the release branch/tag
pnpm install --frozen-lockfile
node setVersion.js
pnpm lint
pnpm build
pnpm typecheck
pnpm test

# Verify all packages have correct version
grep -r "\"version\"" packages/*/package.json
# Should show: "version": "1.1.0" for all packages
```

Run `node setVersion.js` in **write mode** before building: `--dry-run`, `pnpm build`, and `pnpm run pack` do not apply release versions. Keep the generated version changes local to the release checkout.

### Step 7: Create GitHub Release

1. Go to: https://github.com/microsoft/Agent365-nodejs/releases/new
2. Choose the tag: `v1.1.0`
3. Set release title: `Microsoft Agent 365 SDK for Node.js v1.1.0`
4. Add release notes (see template below)
5. Attach build artifacts (if any)
6. Check "Set as the latest release" (if applicable)
7. Click "Publish release"

**Release Notes Template:**
```markdown
# Microsoft Agent 365 SDK for Node.js v1.1.0

## 🎉 What's New

- Feature 1: Description
- Feature 2: Description

## 🐛 Bug Fixes

- Fix 1: Description
- Fix 2: Description

## 💥 Breaking Changes

_None_ (or list breaking changes)

## 📦 Packages

All packages in this release:
- @microsoft/agents-a365-notifications@1.1.0
- @microsoft/agents-a365-runtime@1.1.0
- @microsoft/agents-a365-tooling@1.1.0
- @microsoft/agents-a365-tooling-extensions-claude@1.1.0
- @microsoft/agents-a365-tooling-extensions-langchain@1.1.0
- @microsoft/agents-a365-tooling-extensions-openai@1.1.0

## 📚 Documentation

- [Getting Started](https://github.com/microsoft/Agent365-nodejs/blob/main/README.md)
- [Changelog](https://github.com/microsoft/Agent365-nodejs/blob/main/CHANGELOG.md)
- [Observability migration](https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md)

## Installation

```bash
npm install @microsoft/agents-a365-runtime@1.1.0
```

**Full Changelog**: https://github.com/microsoft/Agent365-nodejs/compare/v1.0.0...v1.1.0
```

### Step 8: Publish to NPM (Optional)

Observability is retired. First complete the [owner-operated npm retirement checklist](#owner-operated-npm-retirement-checklist), including external publisher/old-branch restrictions. Never publish every discovered directory or `*.tgz` file.

Continue in the already installed, version-stamped checkout from Step 6. Do not repeat `pnpm install --frozen-lockfile` after stamping: `setVersion.js` changes internal dependency specifications without updating the lockfile. If starting from a fresh checkout of the approved release commit, complete Step 6 first.

Create a **new** output directory through the guarded root script, which cleans and rebuilds the packages:

```shell
pnpm run pack artifacts/release-candidate
node packPackages.js --verify artifacts/release-candidate
```

Verify that `packages.json` lists exactly the six maintained packages at the intended release version, never `0.0.0-placeholder`, and compare its SHA-256 hashes immediately before publishing. An authorized maintainer may publish **each exact verified tarball**, for example:

```shell
pnpm publish artifacts/release-candidate/microsoft-agents-a365-runtime-<version>.tgz --access public
```

For a prerelease version (for example `3.0.0-preview.<n>`), also pass `--tag next` so the `latest` dist-tag keeps pointing at the newest stable release. Check the result with `npm view @microsoft/agents-a365-runtime dist-tags`.

Repeat only for receipt-listed maintained packages; do not use wildcard publishing or cached drops. CI uploads only its fresh inspected directory and does not publish. External publishers must independently enforce the six-package allowlist and approved commit/receipt; these changes cannot protect old branches, revoke registry credentials, or invalidate already cached artifacts.

---

## Repository release safeguards

Root and pnpm workspace lists explicitly contain six maintained packages; version tooling uses that list. From an installed checkout (see Step 6), CI and releases use the root guarded packaging path:

```shell
node setVersion.js
pnpm run pack artifacts/release-candidate
node packPackages.js --verify artifacts/release-candidate
```

For releases, run `node setVersion.js` in write mode before building or packing and verify the intended version in the receipt; the pack guard does not stamp versions. Use an output directory that does **not** already exist. The guard requires pnpm, rejects physical retired package directories, cleans/rebuilds maintained packages, packs only explicit allowed manifests, and independently inspects all six archives. It checks package identity, dependency sections (including unresolved `catalog:`/`workspace:` specifications), entry points, retired paths/imports/known implementation signatures, and duplicate/missing packages, then emits a SHA-256 `packages.json` receipt. Historical changelog entries are preserved and are not executable implementation.

Reviewed stale `dist` trees from deleted packages must be removed before packing. Do not copy cached `packages/*.tgz`, reuse old output directories, publish by wildcard discovery, or treat a successful individual `pnpm pack` as removal verification. Package owners must publish only verified receipt-listed artifacts from the approved commit. These repository safeguards do **not** revoke already uploaded artifacts, old-branch pipelines, registry permissions, or external release jobs.

## Owner-operated npm retirement checklist

No registry operation is performed by the retirement change. An authorized package owner/maintainer must:

1. Publish the [application migration guide](docs/observability-migration.md) at the canonical link below and announce the breaking removal, including Runtime scope-helper removal. Confirm migration destinations, ownership, and support routing.
2. Audit npm owners/tokens/trusted publishers and every external pipeline, release branch/tag trigger, scheduled job, artifact feed, and manual release runbook. Disable retired-package publishing or backport the allowlist/artifact checks to every branch still allowed to release. Enforce the package-name allowlist independently in the external publisher.
3. Quarantine/delete specifically identified retired cached tarballs and artifacts in external drops/caches. Rebuild from the approved commit into fresh directories; compare receipt hashes immediately before publishing. Do not replay an old successful build.
4. Review all versions/dist-tags of the four exact packages, including prereleases, and confirm authorization. Run the following **only after the migration link is live**, using your normal authenticated npm environment.
5. Check registry deprecation metadata for representative stable/prerelease versions and confirm installation displays the warning. Monitor consumer migration and stop new retired-package releases. Deprecation **warns**; it neither replaces dependencies nor prevents installation. **Do not unpublish.**

[npm's current deprecation syntax](https://docs.npmjs.com/cli/v11/commands/npm-deprecate) is `npm deprecate <package-spec> <message>`. Quoted `@*` targets all versions, including prereleases. This command is workspace-unaware; run once for each exact package:

```shell
npm deprecate "@microsoft/agents-a365-observability@*" "Retired: migrate your application to @microsoft/opentelemetry using useMicrosoftOpenTelemetry(). Migration: https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md"
npm deprecate "@microsoft/agents-a365-observability-hosting@*" "Retired: migrate hosting telemetry to @microsoft/opentelemetry. Migration: https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md"
npm deprecate "@microsoft/agents-a365-observability-extensions-openai@*" "Retired: use OpenAI Agents instrumentation in @microsoft/opentelemetry. Migration: https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md"
npm deprecate "@microsoft/agents-a365-observability-extensions-langchain@*" "Retired: use LangChain instrumentation in @microsoft/opentelemetry. Migration: https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md"
```

These are ready-to-paste owner actions, not commands for CI or this implementation session. Preserve historical changelogs and released package availability.

---

## Post-Release Tasks

### 1. Verify the Published Changelog

Confirm the published tarballs contain the release notes from the approved release commit.
Corrections to shipped notes require a new package version; editing `CHANGELOG.md` on
`main` after publishing does not change existing artifacts.

### 2. Announce the Release

- Post announcement in team channels
- Update documentation sites
- Notify dependent projects
- Social media announcements (if applicable)

### 3. Monitor Release

- Check NPM download stats
- Monitor GitHub issues for bugs
- Watch CI/CD pipelines
- Review user feedback

### 4. Prepare for Next Release

```bash
# Update version.json for next development cycle
# For example, if you just released 1.1.0, prepare for 1.2.0:
```

Edit `version.json`:
```json
{
  "version": "1.2.0-preview.{height}"
}
```

```bash
git add version.json
git commit -m "Prepare for v1.2.0 development"
git push origin main
```

---

## Release Checklist

Use this checklist for each release:

- [ ] All PRs merged to `main`
- [ ] All CI checks passing
- [ ] Release notes drafted
- [ ] `version.json` updated with new base version
- [ ] `CHANGELOG.md` updated for the target version before packing or publishing
- [ ] Version configuration and changelog committed to `main`
- [ ] Release branch created (`release/v{MAJOR}.{MINOR}`)
- [ ] Release tag created (`v{MAJOR}.{MINOR}.{PATCH}`)
- [ ] Tag pushed to GitHub
- [ ] Build successful on release branch
- [ ] All packages have correct version number
- [ ] GitHub release created with notes
- [ ] Packages published to NPM (if applicable)
- [ ] Published tarballs contain the approved changelog
- [ ] Release announced to team
- [ ] `version.json` prepared for next version
- [ ] Documentation updated

---

## Troubleshooting

### Issue: Tag doesn't trigger stable version

**Symptoms**: Version shows `1.1.0-preview.X` instead of `1.1.0`

**Solution**: 
- Verify tag name matches pattern: `v{MAJOR}.{MINOR}.{PATCH}`
- Check that `version.json` at the tag contains that exact version without `-preview.{height}`
- Check `publicReleaseRefSpec` in `version.json`
- Ensure checkout includes tags: `git fetch --tags`

### Issue: Packages have different versions

**Symptoms**: Each package has a different version number

**Solution**:
```bash
# Run version script to synchronize
node setVersion.js

# Verify all packages match
find packages -name package.json -exec grep '"version"' {} \;
```

### Issue: Internal dependencies not updated

**Symptoms**: Package dependencies show old versions

**Solution**: Check that `setVersion.js` is updating dependencies:
```javascript
if (dep.startsWith('@microsoft/agents-a365')) {
  packageJson.dependencies[dep] = version
}
```

### Issue: NPM publish fails

**Symptoms**: "You cannot publish over the previously published versions"

**Solution**:
- Verify you're not trying to republish an existing version
- Check NPM for existing package: `npm view @microsoft/agents-a365-runtime versions`
- Ensure version was properly incremented

### Issue: Git push rejected

**Symptoms**: "Updates were rejected because the remote contains work"

**Solution**:
```bash
git fetch origin
git rebase origin/main
git push origin main
```

---

## Version Examples

### Example 1: Major Release (1.5.2 → 2.0.0)

```bash
# 1. Update version.json
# Change: "version": "1.5.2-preview.{height}"
# To:     "version": "2.0.0"

git add version.json
git commit -m "Bump to v2.0.0 for major release"
git push origin main

# 2. Create release branch and tag
git checkout -b release/v2.0
git push origin release/v2.0

git tag -a v2.0.0 -m "Release version 2.0.0"
git push origin v2.0.0

# 3. Build and verify
pnpm install --frozen-lockfile
node setVersion.js  # Should output: 2.0.0
pnpm build && pnpm test
```

### Example 2: Minor Release (1.1.0 → 1.2.0)

```bash
# 1. Update version.json
# Change: "version": "1.1.0-preview.{height}"
# To:     "version": "1.2.0"

git add version.json
git commit -m "Bump to v1.2.0 for minor release"
git push origin main

# 2. Create release branch and tag
git checkout -b release/v1.2
git push origin release/v1.2

git tag -a v1.2.0 -m "Release version 1.2.0"
git push origin v1.2.0
```

### Example 3: Patch Release (1.1.0 → 1.1.1)

```bash
# 1. Checkout release branch
git checkout release/v1.1

# 2. Cherry-pick bug fixes
git cherry-pick <commit-hash>

# 3. Update version.json if needed
# Change: "version": "1.1.0-preview.{height}"
# To:     "version": "1.1.1"

git add version.json
git commit -m "Bump to v1.1.1 for patch release"
git push origin release/v1.1

# 4. Create tag
git tag -a v1.1.1 -m "Release version 1.1.1 - Bug fixes"
git push origin v1.1.1

# 5. Merge back to main
git checkout main
git merge release/v1.1
git push origin main
```

---

## Best Practices

### ✅ Do's

- Always test the release branch before tagging
- Write clear, detailed release notes
- Follow semantic versioning strictly
- Keep release branches for long-term support
- Document breaking changes prominently
- Coordinate with dependent teams
- Plan releases in advance

### ❌ Don'ts

- Don't skip version numbers
- Don't create releases from feature branches
- Don't forget to update CHANGELOG
- Don't publish without thorough testing
- Don't reuse deleted tags
- Don't modify published releases (create patch instead)

---

## Emergency Hotfix Process

If you need to release an urgent fix:

```bash
# 1. Create hotfix branch from release tag
git checkout -b hotfix/v1.1.1 v1.1.0

# 2. Apply the fix
# ... make changes ...

# 3. Update version.json to 1.1.1
git add version.json
git commit -m "Hotfix: Critical bug fix"

# 4. Tag and push
git tag -a v1.1.1 -m "Hotfix version 1.1.1"
git push origin hotfix/v1.1.1 --tags

# 5. Merge back to release branch and main
git checkout release/v1.1
git merge hotfix/v1.1.1
git push origin release/v1.1

git checkout main
git merge hotfix/v1.1.1
git push origin main
```

---

## Support and Questions

- **Versioning Issues**: See `VERSIONING_MIGRATION.md`
- **Quick Reference**: See `VERSIONING_QUICKREF.md`
- **Build Issues**: Contact DevOps team
- **NPM Publishing**: Contact package maintainers

---

**Document Version**: 1.0  
**Last Updated**: November 2, 2025  
**Maintained By**: DevOps Team
