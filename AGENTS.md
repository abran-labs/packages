# Packages

One repo for the small packages Abran reuses across projects. Each package is a folder at the root. The packages don't depend on each other. Read a package's own `AGENTS.md`, if it has one, before changing it.

Any folder here that Git ignores is a separate repo on Abran's PC: never add or mention it.

## Blood

Packages here are written in Blood and installed straight from this repo with `blood pkg`. There is no registry, and nothing goes to npm.

Abran's older sites have their own copies of the `ui` look and don't use the package. Each one moves over when it is rewritten in Blood.

## Add or release a package

Follow `skills/abran-packages/SKILL.md`. It is also the skill that agents in other projects load to use these packages, so keep it right when a step here changes.

## Rules

- Treat everything here as public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
