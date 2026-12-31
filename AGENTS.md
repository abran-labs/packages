# Packages

One repo for the small packages Abran reuses across projects. Each package is a folder at the root. The packages don't depend on each other. Read a package's own `AGENTS.md`, if it has one, before changing it.

Any folder here that Git ignores is a separate repo on Abran's PC: never add or mention it.

## Blood

Packages here are written in Blood and installed straight from this repo with `blood pkg`. There is no registry, and nothing goes to npm.

`ui` is moving there now. Its TypeScript and React code is the reference for the Blood version and gets deleted once that matches it. No site uses it, so don't add features to it or release it. Abran's existing sites keep their own copies until each one is rewritten in Blood.

## Release a package

1. Raise `version` in its `package.blood`.
2. Commit, then tag that commit `<folder>-v<version>`, for example `ui-v0.1.0`, and push the tag.

Never move a tag: projects lock its commit and contents. Before 1.0, raise the last number for fixes and additions, and the middle one when a project has to change its code.

## Add a package

Make a folder at the root and add it to the table in `README.md`. It belongs here unless it needs its own website or a second registry.

## Rules

- Treat everything here as public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
