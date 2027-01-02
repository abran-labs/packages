---
name: abran-packages
description: >
  AbranLabs's own Blood packages, from the abran-labs/packages repo. Use when
  building or styling a website in Blood (abran.ui has the AbranLabs look and
  themes), or when installing, updating, changing, adding or releasing one of
  his packages. Skip Blood's official packages.
---

# AbranLabs's packages

Each package is a folder in `https://github.com/abran-labs/packages`: folder `ui` is `abran.ui`.

```sh
git ls-remote --tags https://github.com/abran-labs/packages.git   # versions
blood pkg add github:abran-labs/packages@ui-vX.Y.Z --path ui --name abran.ui
blood map 'abran.ui.*' --docs   # its API, and the folder it was downloaded to
```

Read the `README.md` in that folder before writing code: it matches the installed version.

To update, run `blood pkg add` again with a newer tag. `blood pkg update` stays on the old one.

If a package lacks something or looks wrong, change the package, not your project. To change, add or release one, work in a checkout of the repo and follow its `AGENTS.md`. On AbranLabs's PC, `readlink -f` on this skill's folder leads to it.
