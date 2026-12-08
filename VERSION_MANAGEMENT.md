# Version Management - Local vs CI Builds

## Overview

The `setVersion.js` script supports two modes of operation to handle versioning appropriately for different build contexts.

## Build Modes

### 🏠 Local Development (Dry-Run Mode)

**When to use:** Building and testing locally

**Command:**
```bash
node setVersion.js --dry-run
# OR
node setVersion.js --local
# OR
pnpm run version:check
```

**What happens:**
- ✅ Calculates semantic version from git history
- ✅ Shows what version would be set
- ❌ Does NOT write to package.json files
- ❌ Does NOT modify any files on disk

**Why?**
- Prevents package.json changes from appearing in `git status`
- Keeps your working directory clean
- No accidental commits of auto-generated versions
- You can still see what version would be used

### 🏗️ CI/CD Builds (Write Mode)

**When to use:** During CI/CD pipeline for packaging and publishing

**Command:**
```bash
node setVersion.js
# OR
pnpm run version
```

**What happens:**
- ✅ Calculates semantic version from git history
- ✅ Updates root package.json
- ✅ Updates all packages/*/package.json files
- ✅ Synchronizes internal dependencies
- ✅ Files are written to disk for packaging

**Why?**
- Needed for `pnpm run pack` to create packages with correct versions
- Required for publishing to npm registry
- Versions are in build artifacts, not source control

Run it **before** building. The Runtime package's `prebuild` script writes the package version into
`src/version.ts`, which is sent in the `User-Agent` header, so building first embeds the placeholder version.

## Usage Examples

### Example 1: Local Build and Test

```bash
# Build packages
pnpm build

# Check what version would be used (no file changes)
pnpm run version:check

# Run tests
pnpm test

# Your git status is still clean!
git status
# On branch feature/my-feature
# nothing to commit, working tree clean
```

### Example 2: Create Local Package for Testing

```bash
# Set versions for packaging (will modify files)
node setVersion.js

# Clean, build, and pack the six maintained packages
pnpm run pack

# Now you have versioned packages to test!
# But remember to discard the version changes before committing:
git checkout -- package.json packages/*/package.json
```

### Example 3: CI Pipeline

```yaml
# .github/workflows/ci.yml (simplified)
- name: Set Version
  run: node setVersion.js  # No --dry-run flag!

- name: Build
  run: pnpm build

- name: Test
  run: pnpm test

- name: Package
  run: pnpm run pack
```

## Understanding Version Sources

### In Source Control (Git)

**Root and package package.json:**
```json
{
  "name": "@microsoft/agents-a365-tooling",
  "version": "0.0.0-placeholder",
  "dependencies": {
    "@microsoft/agents-a365-runtime": "workspace:*"
  }
}
```

**version.json** (the base version for the current major release):
```json
{
  "version": "3.0.0-preview.{height}"
}
```

The committed `0.0.0-placeholder` versions are **static placeholders**. `version.json` is the only
place where the major, minor, and patch versions are set.

### During CI Build (After setVersion.js)

**Package package.json:**
```json
{
  "name": "@microsoft/agents-a365-tooling",
  "version": "3.0.0-preview.3",
  "dependencies": {
    "@microsoft/agents-a365-runtime": "3.0.0-preview.3"
  }
}
```

These are **calculated versions** based on git commit height. Internal `@microsoft/agents-a365-*`
dependencies are set to the same version.

## Command Reference

| Command | Mode | Modifies Files | Use Case |
|---------|------|----------------|----------|
| `node setVersion.js` | Write | ✅ Yes | CI/CD builds |
| `node setVersion.js --dry-run` | Dry-run | ❌ No | Local development |
| `node setVersion.js --local` | Dry-run | ❌ No | Local builds |
| `pnpm run version` | Write | ✅ Yes | CI/CD pipeline |
| `pnpm run version:check` | Dry-run | ❌ No | Check version locally |
| `pnpm run version:local` | Dry-run | ❌ No | Local builds |
| `node setVersion.js --help` | Help | ❌ No | Show documentation |

## Flags

- `--dry-run` / `-d` - Calculate versions without writing to disk
- `--local` / `-l` - Alias for --dry-run (for local development)
- `--help` / `-h` - Show help message

## Resetting Versions

If you accidentally ran `setVersion.js` without `--dry-run` and need to clean up:

```bash
# Discard the version changes in all package.json files
git checkout -- package.json packages/*/package.json

# Check that versions are back to the placeholder
git diff
```

## Best Practices

### ✅ Do's

- ✅ **Always use `--dry-run` for local builds**
- ✅ **Only run without flags in CI/CD**
- ✅ **Keep placeholder versions in source control**
- ✅ **Use `pnpm run version:check` to see calculated version**
- ✅ **Run `node setVersion.js` in CI before building**

### ❌ Don'ts

- ❌ **Don't commit auto-generated versions**
- ❌ **Don't run `setVersion.js` without flags locally**
- ❌ **Don't manually edit version in package.json**
- ❌ **Don't add package.json to .gitignore**

## Troubleshooting

### Problem: Modified package.json files in git status

```bash
# You ran: node setVersion.js
# Now git shows modified package.json files

# Solution: Discard the version changes
git checkout -- package.json packages/*/package.json
```

### Problem: Can't tell what version will be used in CI

```bash
# Solution: Use dry-run mode
node setVersion.js --dry-run

# Output shows calculated version without modifying files
# 📦 Calculated version: 3.0.0-preview.3
```

### Problem: Need to create a local package with version

```bash
# Set version first (will modify files temporarily)
node setVersion.js

# Clean, build, and pack all maintained packages in a fresh inspected output directory
pnpm run pack

# Discard the version changes before committing
git checkout -- package.json packages/*/package.json
```

## Integration with CI/CD

### GitHub Actions

```yaml
- name: Checkout with full history
  uses: actions/checkout@v4
  with:
    fetch-depth: 0  # Required for git versioning

- name: Install dependencies
  run: pnpm install --frozen-lockfile

- name: Set versions (CI mode)
  run: node setVersion.js  # No flags = write mode

- name: Build
  run: pnpm build

- name: Test
  run: pnpm test

- name: Package
  run: pnpm run pack
```

### Azure DevOps

```yaml
- script: |
    pnpm install --frozen-lockfile
    node setVersion.js  # No flags for CI
    pnpm build
    pnpm test
    pnpm run pack
  displayName: 'Build and Package'
```

## Summary

Release only the six maintained packages listed in the guarded pack output's `packages.json` receipt. Never discover/publish cached tarballs by wildcard. Observability packages are retired; see the [migration and owner checklist](docs/observability-migration.md). External/old-branch pipelines need independent allowlist enforcement.

| Aspect | Local Development | CI/CD Build |
|--------|-------------------|-------------|
| **Command** | `--dry-run` / `--local` | No flags |
| **File Changes** | None | Yes |
| **Git Status** | Clean | Modified (build artifacts only) |
| **Purpose** | Development/Testing | Packaging/Publishing |
| **Version Committed** | Never | Never (only in artifacts) |

---

**Key Takeaway:** Use `--dry-run` locally to keep your git working directory clean, and let CI handle the actual version writing for packages.
