# Packages

One repo for the small packages AbranLabs reuses across projects. Each package is a folder at the root. The packages don't depend on each other. Read a package's own `AGENTS.md`, if it has one, before changing it.

Any folder here that Git ignores is a separate repo on AbranLabs's PC: never add or mention it.

## Blood

Packages here are written in Blood and installed straight from this repo with `blood pkg`. There is no registry, and nothing goes to npm.

AbranLabs's older sites have their own copies of the `ui` look and don't use the package. Each one moves over when it is rewritten in Blood.

## Add a package

1. Run `blood new NAME --lib --name abran.NAME` here. Delete the `AGENTS.md`, `.gitignore` and `.gitattributes` it makes.
2. In its `package.blood`, set `version: "0.0.1"` and `caps` to only the access it needs, or `[]`.
3. Add `"NAME"` to `members` in `workspace.blood`.
4. Copy in `LICENSE`, write a short `README.md`, and add a row to the table in the root `README.md`.
5. Release it.

## Release a package

1. Raise `version` in its `package.blood`: the last number for fixes and additions, the middle one if projects must change their code.
2. Put the new tag in the install commands of both READMEs.
3. Run `blood check && blood lint && blood test`, commit and push.
4. Run `git tag NAME-vX.Y.Z && git push origin NAME-vX.Y.Z`. Never move a tag: projects lock its contents.
5. Install it in an empty project and run `blood check` there.
6. Run `gh release create NAME-vX.Y.Z --verify-tag --title "NAME X.Y.Z" --notes "..."` with a few plain bullets on what changed for sites using it.

`skills/abran-packages` is the skill agents in other projects load to use these packages.

## Rules

- Treat everything here as public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
