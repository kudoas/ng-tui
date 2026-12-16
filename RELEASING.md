# Releasing @kudoas/ng-tui

Pushes to `main` in `kudoas/ng-tui` run Release Please through `.github/workflows/release.yml`. The workflow publishes `@kudoas/ng-tui` to npm when that run creates a GitHub release and the repository variable `NPM_PUBLISH_ENABLED` is `true`. [Release Please action outputs](https://github.com/googleapis/release-please-action#outputs)

## First release

1. In **Settings → Actions → General → Workflow permissions**, check that **Allow GitHub Actions to create and approve pull requests** is enabled. [GitHub Actions settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests)
2. For a new package, leave `NPM_PUBLISH_ENABLED` unset. npm requires an existing package before you can configure a trusted publisher. [npm trust prerequisites](https://docs.npmjs.com/cli/v11/commands/npm-trust/#prerequisites)
3. When ready to promote `develop` to `main`, include a releasable commit such as `feat: introduce the Angular terminal renderer`. If squash-merging, use the `feat:` message for the squash commit. [Release Please commit types](https://github.com/googleapis/release-please#step-1-ensure-releasable-units-are-merged)
4. Review the Release Please PR for `0.1.0`. Merge it into `main` after checks pass and confirm that GitHub created the release and tag `v0.1.0`.

From a clean checkout with Node.js 26 and Bun 1.4.4, build and test the archive from the release tag.

```sh
git fetch origin tag v0.1.0
git switch --detach refs/tags/v0.1.0
bun install --frozen-lockfile
bun run test
bun run check:package ./release.tgz
npm publish ./release.tgz --access public --dry-run
```

Confirm the dry run reports `@kudoas/ng-tui@0.1.0`. Sign in with `npm login` as an authorized npm maintainer with 2FA, then run `npm publish ./release.tgz --access public` and approve the prompt. Verify with `npm view @kudoas/ng-tui@0.1.0 version`. [Publishing a scoped public package](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages/#direct-publishing)

## Enable trusted publishing

On npmjs.com, open **@kudoas/ng-tui → Settings → Trusted publishing** and add a **GitHub Actions** publisher. Enter `kudoas` for the owner, `ng-tui` for the repository, and `release.yml` for the workflow filename. Leave the environment field blank and allow direct `npm publish`. Create the configuration when the next release is ready so the first successful OIDC publish can validate it within two days. [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)

Before merging that release PR, set `NPM_PUBLISH_ENABLED` to `true` under **GitHub Settings → Secrets and variables → Actions → Variables**. [GitHub repository variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables#creating-configuration-variables-for-a-repository)

## Routine releases

Merge releasable Conventional Commits into `main`. Review the Release Please PR and approve its CI runs if GitHub prompts you. Merge once checks pass. Verify both the GitHub release tag and the matching npm version with `npm view`, using the new version in place of `0.1.0`. [Release Please](https://github.com/googleapis/release-please#whats-a-release-pr) · [GitHub workflow approvals](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow)

## Recovery

- If Release Please cannot open its PR, check the Actions PR setting and retry the failed run. If there is no error, check for a releasable commit on `main`. [Release Please troubleshooting](https://github.com/googleapis/release-please#release-please-bot-does-not-create-a-release-pr-why)
- If the GitHub release exists and its version is absent from npm, check the `publish` job and `NPM_PUBLISH_ENABLED`. For OIDC errors, check the publisher fields, direct publish permission, and `id-token: write`. Recreate an expired publisher. After fixing the cause, rerun only the failed `publish` job to reuse the release outputs. If it was skipped, use the interactive procedure from the tag for the latest release. A fresh run publishes only newly created releases. [npm troubleshooting](https://docs.npmjs.com/trusted-publishers/#troubleshooting) · [GitHub job reruns](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)
- If the version is already on npm and needs a fix, release a new version. npm reserves published versions permanently. [npm publish](https://docs.npmjs.com/cli/v11/commands/npm-publish/)
