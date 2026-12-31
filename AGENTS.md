# Packages

One repo for the small packages Abran reuses across projects. Each package is a folder at the root, published as `@abran-labs/<folder>`. The packages don't depend on each other. Read a package's own `AGENTS.md`, if it has one, before changing it.

`ui` is the only package for now. `onboard-kit/`, `rolink/` and `ai-auth-kit/` may sit in this folder on Abran's PC. They are separate repos, ignored here: don't add them unless he asks.

## Change a package

1. Run `bun install` once at the root. There is one `bun.lock` for everything.
2. Edit, then run `bun run check && bun run test && bun run build`, at the root for all packages or in one folder for that package.
3. If people who install it should get the change, add a release note as `.changeset/<any-name>.md`:

   ```md
   ---
   "@abran-labs/ui": patch
   ---

   What changed, in one sentence for the people using it.
   ```

   Before 1.0, use `patch` for fixes and additions, and `minor` when a site or tool has to change its code. Never edit `version` or `CHANGELOG.md` by hand.

## Release

`.github/workflows/publish.yml` runs on every push to `main`. With release notes waiting, it opens a pull request with the new versions and changelogs. Merging that publishes to npm. Merging is a release, so it needs Abran's word.

It does nothing until the repository variable `RELEASES` is `on`.

## Add a package

It belongs here unless it needs its own website or a second registry.

1. Make the folder with a `package.json` that has `check`, `test` and `build` scripts, `"publishConfig": { "access": "public" }`, and `repository` set to this repo with the folder as `directory`.
2. Add the folder to `workspaces` in the root `package.json` and to the table in `README.md`.
3. npm accepts automatic releases only for a package that already exists. Abran publishes the first version by hand from its folder, then allows the workflow:

   ```sh
   npm publish
   npm trust github @abran-labs/<folder> --file publish.yml --repo abran-labs/packages --allow-publish
   ```

   npm drops that permission if the workflow hasn't released anything within two days.

## Blood

These packages are meant to move to Blood over time. A Blood package goes in its own root folder like any other, listed in a root `workspace.blood`. Blood has no registry: projects install from a Git tag of this repo plus the folder name.

## Rules

- Treat everything here as public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
- No npm tokens in GitHub: the workflow signs in through trusted publishing.
