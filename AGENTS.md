# Packages

One repo for the small packages Abran reuses across projects. Each package is a folder at the root. The packages don't depend on each other. Read a package's own `AGENTS.md`, if it has one, before changing it.

Any folder here that Git ignores is a separate repo on Abran's PC: never add or mention it.

## Blood

Packages here are written in Blood and installed straight from this repo with `blood pkg`. There is no registry, and nothing goes to npm.

Abran's older sites have their own copies of the `ui` look and don't use the package. Each one moves over when it is rewritten in Blood.

## Release a package

1. Raise `version` in its `package.blood`, and the tag in the install commands of both READMEs.
2. Commit, then tag that commit `<folder>-v<version>`, for example `ui-v0.1.0`, and push the tag.

Never move a tag: projects lock its commit and contents. Before 1.0, raise the last number for fixes and additions, and the middle one when a project has to change its code.

## Add a package

Make a folder at the root and add it to the table in `README.md`. It belongs here unless it needs its own website or a second registry.

## Rules

- Treat everything here as public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
