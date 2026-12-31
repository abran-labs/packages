# Packages

One public repo for small packages. Each folder at the root with a `package.json` is one npm package, named `@abran-labs/<folder>`, with its own dependencies, lockfile, README and licence. Read the package's own `AGENTS.md` before changing it.

## Change a package

1. Edit it on `main`, or on a branch for anything with several steps.
2. In its folder, run `bun run check && bun test && bun run build`.
3. To release, raise `version` in its `package.json` in the same push. `.github/workflows/publish.yml` publishes every version that npm doesn't have yet. Without a new version, nothing is released.

Before 1.0, raise the last number for fixes and additions, and the middle one when a site has to change its code. A published version can't be replaced.

## Add a package

1. Make the folder. `package.json` needs `check`, `test` and `build` scripts, `"publishConfig": { "access": "public" }`, and a `repository` with this repo's URL and the folder as `directory`.
2. Add it to the table in `README.md`.
3. npm only accepts automatic releases for a package that already exists, so the owner publishes the first version by hand from the folder, then allows the workflow:

   ```sh
   npm publish
   npm trust github @abran-labs/<folder> --file publish.yml --repo abran-labs/packages --allow-publish
   ```

   npm drops that permission if the workflow hasn't released a version within two days.

## Rules

- This repo is public. No secrets, private hostnames, server paths or customer data.
- Keep working notes in a git-ignored `notes/` folder.
- No npm tokens in GitHub: the workflow signs in through trusted publishing.
