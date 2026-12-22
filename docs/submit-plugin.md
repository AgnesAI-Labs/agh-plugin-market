# Submit a public plugin to the AGH Market

English | [简体中文](submit-plugin.zh-CN.md) · [Market repository](../README.md)

This guide takes you from a public GitHub plugin repository to a listing in **Plugins → Plugin marketplace** in Agnes Harness (AGH). Your plugin stays in your repository. In a single market pull request (PR), update the catalog data and generate both README tables. The listing points to an exact Git commit rather than a branch or a moving tag.

You need a GitHub account, Git, a text editor, Node.js 24 (also used in CI), and permission to publish a tag in the plugin repository (or a maintainer who can publish it for you). You push to your own fork using your own GitHub account; you do not need market write access or special credentials. There is no public-submitter allowlist or organization membership requirement. The release itself must authorize the account that opens the PR.

`Octo-Cat`, `agh-example`, `@octo-cat/example`, and `1.2.3` are examples throughout. Use your own repository owner, repository, package, and release version consistently in both repositories.

## 1. Prepare the plugin repository

Create or use your own **public** GitHub repository. Use its canonical URL, `https://github.com/OWNER/REPO`, without a `.git` suffix, final slash, query, or fragment. If the repository was moved or renamed, use its current URL, not a redirect.

**Before opening a market PR for a new listing or version, make sure the plugin repository has the GitHub Topic `agh-plugin`.** On the plugin repository's home page, select the gear next to **About**, enter `agh-plugin` under **Topics**, and save. If you cannot edit those settings, ask a repository admin and wait until the topic appears in **About**. This is a repository topic, not a PR label or a release tag. It makes the repository discoverable on the [GitHub topic page](https://github.com/topics/agh-plugin); it does not publish the plugin by itself.

Place `package.json` in the repository root. Name the package `@<lowercase-github-owner>/<name>`: for `https://github.com/Octo-Cat/agh-example`, use `@octo-cat/example`. The name after the slash starts with a lowercase letter or digit and can also contain `.`, `_`, and `-` after its first character. Keep the full package name at most 214 characters. The scopes `agnes`, `agnesai`, `agnes-ai`, `agnesai-labs`, `agnes-harness`, and `agnes-showcase` are reserved, regardless of case. The package version must be a stable `X.Y.Z` with no `v` prefix in the manifest, no prerelease or build suffix, and no leading zeroes in the components.

Set `engines.agh` in the root `package.json` before tagging every new version you submit. Declare the AGH release versions your plugin supports (for example, `">=0.1.0 <1.0.0"` on current `0.x` releases; this is the AGH release version, separate from `agnes.plugins[].apiRange` such as `"^5.0.0"`). Use a nonblank range of at most 500 UTF-16 code units with AGH-supported syntax (`*`, exact versions, `^`, `~`, `x` wildcards, and space-separated comparators). Do not use `||` or hyphen ranges.

If you are starting from scratch, this is a minimal read-only [Bundle](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/bundles-and-profiles.md). It publishes a profile that requests a read-only tool policy, without an executable plugin entry:

```json
{
  "name": "@octo-cat/example",
  "version": "1.2.3",
  "license": "MIT",
  "engines": { "agh": ">=0.1.0 <1.0.0" },
  "agnes": {
    "provides": ["bundle"],
    "bundles": {
      "research": {
        "profile": {
          "toolPolicy": { "readOnly": true }
        }
      }
    }
  }
}
```

For your own package, choose the [plugin kind](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/choose-a-plugin-type.md) that fits, and see [plugin metadata](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/plugin-metadata.md) for optional package display fields (`agnes.metadata`), local package docs (`agnesDocs`), and shared tools (`agnes.sharedTools`). `agnes.provides` must list at least one distinct label from `tool`, `loop`, `model-adapter`, `mcp`, `skills`, `ui`, `bundle`, and `service` (AGH itself also recognizes `channel` for IM channel adapters, but the market index validator currently accepts only those eight labels). Do not use `agnes.extensions` or a root `agnes.extension.json` for a market plugin.

- Add a root `LICENSE` file with the terms you declare in `package.json` (`MIT` is only an example; a root `COPYING` file also counts). Both the manifest declaration and the file are checked.
- Commit the actual runtime files needed from Git, including build output if the manifest points to it. Local paths in `main`, `exports`, client descriptors and their entry or skin files, declared icon or brand assets, and optional root `agnesDocs` Markdown files must resolve to files in the tagged tree. Use concrete export paths, not wildcard patterns.
- A package with explicit `agnes.plugins` entries needs `main` or `exports`; each entry needs a nonempty `export` and a tested `apiRange` (current AGH Extension API is `5.32.0`, so typical plugins declare `"^5.0.0"`, or `"^5.31.0"` / `"^5.32.0"` when using task handoffs or custom read-only navigation cards). Keep each `agnes.plugins` entry to the documented AGH entry keys (`export`, `apiRange`, `id`, `runtime`, `config`, `configSchema`, `configReload`, `default`, `provide`, `inject`, `optionalInject`, `services`, `capabilities`, `uiEntries`, `metadata`); AGH rejects unknown fields such as `name`, `title`, `description`, or `author` during installation.
- If `package.json` declares `agnes`, AGH treats the repository as a plugin package and does not import a standalone root `mcp.json`; declare MCP integrations through supported AGH plugin or [MCP](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/guide/mcp.md) contracts.
- For automatic public admission, every explicit `agnes.plugins` entry must have `"capabilities": {}`. A data-only Bundle like the example has no such entries and needs no capability declaration. Declare the capabilities you actually need: nonempty capabilities, install lifecycle scripts, runtime dependencies (including optional, peer, and bundled dependencies), or sensitive API references such as environment access, network calls, or child processes require manual review.
- Do not commit secrets or machine-local credentials. Keep the release reviewable: links, submodules, Git LFS pointers, unsupported or unsafe paths, `node_modules`, and `fixtures/out` leave gaps in review coverage, and AGH itself refuses Git installs containing `node_modules`, `.git`, or `fixtures/out` (`excluded-directory`). Opaque archives, native code, and unrecognized binary files are not covered; recognized media may be listed but its binary contents are not scanned. Keep the tagged tree within the review limits of 4,000 files, 8 MiB per file, and 40 MiB total.

<a name="plugin-ui-before-submission"></a>

### Choose your plugin UI before submission

For a first listing or an update, choose how your plugin should appear in AGH. Market listing and static release review do not install, trust, or enable the plugin. Installing, trusting, and enabling it in AGH can make its backend features available under their existing permissions, but does not authorize its native JavaScript or CSS in the official Workbench.

AGH admits third-party native UI only through explicit approval of the exact reviewed client: either **additive plugin UI** (for sidebar pages and contextual session panels without taking over the workbench) or **application adoption / presentation role choice** in **Settings → Interface & apps**. AGH produces `documentAdmission` (including `approved-additive` for additive UI). It is not a plugin manifest or market index field. The `ui` label in `provides` grants no permission.

| What you need | Which path to use |
| --- | --- |
| No UI | Keep the existing submission or update flow. |
| Short explanation or configuration link in Settings, the sidebar, or the Workbench | Use optional [`agnes.plugins[].uiEntries`](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/develop/frontend.md) on a managed install that is trusted and enabled. AGH renders the entry without loading plugin JavaScript or CSS. |
| Session cards, tables, forms, or read-only inline navigation cards | Prefer official [Intelligent UI](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/develop/intelligent-ui-web.md). Tools and bound wakes can also emit read-only [inline navigation cards](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/workbench-panels.md#read-only-inline-navigation-cards) (`ToolResult.details.navigationCard` or `BoundWakeInput.navigationCard`, Extension API 5.31.0+; custom read-only components in 5.32.0+). Neither requires full application adoption or accepts generated JavaScript. |
| Native sidebar pages and contextual session panels without taking over the workbench | Use [additive plugin UI](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/applications.md#offer-pages-without-application-adoption): omit `agnes.application` and set `supportsAdditiveUi: true` on one published `lifetime: "profile"` client descriptor with a stable `client.id` and unique `homeEntries` (plus optional `ctx.workbenchPanels.register` session panels and Extension API 5.31.0 `ClientContribution.handoffs`). Users approve or revoke it during install review or in plugin details without changing their adopted application or appearing in **Settings → Interface & apps**; see [adding and revoking plugin interfaces](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/guide/packages.md#add-plugin-interface). |
| Full application (brand, home, skin, agents, conversation workbench) or standard interface replacement | Declare `agnes.application` or the [presentation role](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/presentations.md) you replace. In **Settings → Interface & apps**, [preview and explicitly adopt the application](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/applications.md), or explicitly choose the role where appropriate. |

For native UI, test the exact tag and pinned commit you plan to submit on a clean instance of your target AGH version:

1. Install, trust, and enable the plugin without approving its native UI (clear **Add this plugin’s interface to the current workbench** for additive UI, and do not adopt an application or choose a role). Confirm that the official interface stays in place and that the backend features you claim work, where applicable.
2. Preview and approve the exact client: use **Review and add interface** (or the install-review option) for additive UI, or adopt the application / choose a role in **Settings → Interface & apps**. Confirm that the intended UI appears, including declared sidebar pages (the official sidebar scrolls when there are more than eight entries) and [Workbench panels](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/workbench-panels.md) (overflowing into **More** beyond five dock tabs).
3. Revoke the approval (**Revoke interface approval** in plugin details for additive UI, or restore the official interface / open `/?admin` / run `agh app clear` for an application or role), reload affected workbench tabs, and confirm that the official interface returns.

Record the tested AGH version, plugin commit, required enablement and approvals, and results in the plugin README or market PR description. `engines.agh` is your compatibility declaration, not a test result. Declare the versions you actually support rather than guessing a minimum. These are testing recommendations, not new market submission checks.

### Bundle third-party JavaScript for release

If your plugin uses pure JavaScript dependencies that can be bundled, use a tool such as esbuild or Rollup **before tagging the release**. Include those dependencies in the output (for example, `dist/index.js`) instead of relying on users to download them after installing the plugin.

1. Bundle the third-party JavaScript your entry needs at runtime. For backend entries, keep SDK modules supplied by AGH external as described in [Host-provided dependencies](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/quickstart.md#host-provided-dependencies) and declare compatible ranges in `agnes.hostProvidedExternals` as needed. For browser client entries, keep the host import-map singletons in [`CLIENT_PLATFORM_IMPORTS`](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/packages/protocol/src/client-platform-imports.ts) external (such as `react`, `react/jsx-runtime`, `@agnes/web-client`, `@agnes/web-ui`, `@agnes/protocol`, `@agnes/sdk/browser`, `@agnes/sdk`, and the optional public renderers in [Build a presentation plugin](https://github.com/AgnesAI-Labs/agnes-harness/blob/main/docs/extend/presentations.md)) rather than bundling duplicate copies.
2. Point `main` or `exports` at the bundled output. Commit that output and the required third-party licenses or `NOTICE` files in the release commit. Do not commit `node_modules`. AGH installs the pinned Git snapshot from the market; an npm lockfile in the repository does not cause AGH to run `npm ci`.
3. Remove a package from runtime dependency fields only if the release output no longer needs to load it separately. Packages still needed at build time can stay in `devDependencies`. Before tagging, test installing and using the pinned Git commit in a clean AGH environment without your development checkout's `node_modules` (for example, `agh plugins add git:https://github.com/OWNER/REPO#<COMMIT>` in an isolated `AGH_HOME`).

Releases that still need separately loaded dependencies are flagged as `RUNTIME_DEPENDENCIES` and require manual review. Do not hide dependencies to pass review. Bundling changes how dependencies are delivered: the reviewer still scans the output, and the other automatic-admission rules still apply.

## 2. Authorize the account that will open the PR

Get the **numeric GitHub account ID** of the person who will click **Create pull request**. With GitHub CLI, sign in as that account and run:

```sh
gh api user --jq .id
```

Without GitHub CLI, open `https://api.github.com/users/YOUR-GITHUB-LOGIN` in a browser, replacing `YOUR-GITHUB-LOGIN` with that account's login, and read its top-level `id` (not `node_id`).

In the **plugin** repository root, create `agh.market.json`:

```json
{
  "repository": "https://github.com/Octo-Cat/agh-example",
  "submitters": [12345]
}
```

Replace the URL and `12345` with your canonical repository URL and the real account ID. The only allowed keys are `repository` and `submitters`; the URL must identify the same GitHub repository as the indexed source (case is ignored when checking this proof). List 1–32 distinct positive safe integers, without quotes. The check uses the account that opened the PR, not the author of a Git commit or the owner of the fork. The proof must be in the **exact tagged commit**; adding it later on the default branch will not authorize an older tag.

## 3. Publish and verify an immutable tag

In the **plugin** repository, commit the manifest, `agh.market.json`, license, and any required runtime files. Push that commit and tag it `vX.Y.Z` with the exact manifest version. For example, after committing the release, with `origin` pointing to the public plugin repository:

```sh
git push origin HEAD
git tag -a v1.2.3 -m 'Release 1.2.3'
git push origin refs/tags/v1.2.3
```

Record the commit SHA and its committer timestamp in Unix seconds (two separate values for the catalog):

```sh
RELEASE_SHA=$(git rev-parse 'v1.2.3^{commit}')
printf '%s\n' "$RELEASE_SHA"
git show -s --format=%ct "$RELEASE_SHA"
```

Verify the tag is accessible directly from the **public** repository without credentials or redirects:

```sh
GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c http.followRedirects=false ls-remote --exit-code \
  https://github.com/Octo-Cat/agh-example 'refs/tags/v1.2.3' 'refs/tags/v1.2.3^{}'
```

For an annotated tag, compare the SHA on the `^{}` line (the peeled commit), not the tag object's SHA. A lightweight tag has just the tag line. The commit must match `RELEASE_SHA`, all 40 lowercase hexadecimal characters. If the release content needs a change after the tag is pushed, publish a new version and tag; never move or reuse the old tag.

## 4. Fork the market and add one listing

On [AgnesAI-Labs/agh-plugin-market](https://github.com/AgnesAI-Labs/agh-plugin-market), choose **Fork** if you do not already have a fork. Clone the **market fork** (not the plugin repository) and create a topic branch from the latest upstream `main`. Replace `YOUR-FORK-OWNER` with the account or organization that owns your fork:

```sh
git clone https://github.com/YOUR-FORK-OWNER/agh-plugin-market.git
cd agh-plugin-market
git remote add upstream https://github.com/AgnesAI-Labs/agh-plugin-market.git
git fetch upstream main
git switch -c submit-example upstream/main
```

If you already cloned your fork, use that checkout and add the `upstream` remote only if it does not exist. If you work directly in the market repository, `origin` can serve as `upstream` in these commands; still use a separate branch.

Make the data changes in these two files:

1. In [`plugins.txt`](../plugins.txt), append one line at the end, `https://github.com/Octo-Cat/agh-example` (replace it with your URL). Do not add a `# pin:` line for the first listing.
2. In [`docs/index.json`](index.json), paste the following **single object** after the last entry in the `plugins` array, separated from that entry by a comma. Do not add a trailing comma after the new entry or replace the whole file. Leave every existing entry, source-list line, and top-level field unchanged.

```json
{
  "name": "@octo-cat/example",
  "repository": {
    "url": "https://github.com/Octo-Cat/agh-example"
  },
  "versions": [
    {
      "version": "1.2.3",
      "publishTimestamp": 1795086102,
      "source": {
        "type": "git",
        "url": "https://github.com/Octo-Cat/agh-example",
        "commit": "0123456789abcdef0123456789abcdef01234567"
      },
      "engines": { "agh": ">=0.1.0 <1.0.0" }
    }
  ]
}
```

Replace the sample name, both URLs, version, timestamp, and commit. Use a stable version without `v` and with at most 128 characters. Set `publishTimestamp` to the Git committer time from step 3, as an integer from `1` to `253402300799` in seconds. Use the full commit SHA. Use the same URL spelling in both fields and in `plugins.txt`. `repository` has only `url`. `source` has only `type`, `url`, and `commit`. Each package name and repository must be unique.

Copy `engines.agh` exactly as written in the pinned root `package.json`, including any spaces in the string. The index's `engines` object accepts only `agh`, even if your manifest declares other engines. The projection command in step 5 fills in only `provides`.

The sample omits optional display fields. If you add them to the new row:

| Field | Allowed value |
| --- | --- |
| `title`, `description` | A nonempty plain string of at most 500 characters without `<` or `>`, or a nonempty map using `en` and/or `zh-cn` with the same limits per value. |
| `author` | The repository owner's GitHub login (user or organization; case-insensitive), with the same plain-text limits. |
| `homepage` | Exactly the same URL as `repository.url`. |
| `metadata` | Only `keywords`, `labels`, and `sortKeys`. Use `keywords` from the manifest or `[]`, up to 32 nonempty plain strings of at most 64 characters each and no `<` or `>`; use exactly `[]` for `labels` and `{}` for `sortKeys`. |

You do not need to clone other plugins or rebuild the index. Keep the four submission files ordinary and non-executable and the index within 2 MiB (2,097,152 bytes).

## 5. Check the diff and open the pull request

From the **market** checkout, generate the pinned version's `provides` and both README tables, then validate against the upstream base. Replace `@octo-cat/example@1.2.3` with your package name and version:

```sh
git fetch upstream main
node tools/project-provides.mjs --write '@octo-cat/example@1.2.3'
node tools/sync-readmes.mjs
node tools/validate-index.mjs "$(git rev-parse upstream/main)"
git status --short
git diff --stat upstream/main
git diff upstream/main
```

The projection command and the required check both verify that `refs/tags/vX.Y.Z` in the listed repository resolves to the pinned commit. The required check verifies the `agh-plugin` Topic and checks that `provides` and `engines.agh` match the pinned root manifest. It also compares `publishTimestamp` with that commit's Git committer time.

A missing declaration, mismatched value, or unavailable evidence blocks the submission. If only the index is wrong, copy the value from the pinned root `package.json`. If the pinned manifest lacks a valid declaration, publish a new version with one. Do not move an existing tag. Tag and Git object requests do not use credentials. If GitHub rate limits public requests or is unavailable, retry when access returns.

The validator does not review release contents or verify account authorization. The diff for a first listing should contain only your new URL, your new index row (plus the JSON separator), and its generated row in each README. Do not hand-edit either table or change surrounding README text. Then commit and push the branch to your fork:

```sh
git add -- plugins.txt docs/index.json README.md README.zh-CN.md
git commit -m 'List @octo-cat/example 1.2.3'
git push -u origin submit-example
```

On GitHub, go to the [upstream Pull requests page](https://github.com/AgnesAI-Labs/agh-plugin-market/pulls) and choose **New pull request → compare across forks**. Set the **base repository** to `AgnesAI-Labs/agh-plugin-market`, **base** to `main`, **head repository** to your fork, and **compare** to `submit-example`. Review **Files changed**, give the PR a title and description identifying the plugin and tag, and choose **Create pull request** using the authorized account. Do not include credentials in the PR or its commits. A draft will not auto-merge; mark it **Ready for review** when it is ready.

If upstream `main` advances, update your existing PR branch instead of opening a new PR:

```sh
git fetch upstream main
git merge --no-commit upstream/main
```

If the source list or index conflicts, keep the upstream rows intact and append yours last. If the plugin is already listed upstream, do not duplicate it; use the update procedure below. For a catalog-only PR, take both README files from upstream (even if they did not conflict) and regenerate the tables from the resolved data:

```sh
git restore --source=upstream/main --worktree -- README.md README.zh-CN.md
node tools/project-provides.mjs --write '@octo-cat/example@1.2.3'
node tools/sync-readmes.mjs
node tools/validate-index.mjs "$(git rev-parse upstream/main)"
git diff upstream/main
git add -- plugins.txt docs/index.json README.md README.zh-CN.md
```

Use your actual package name and submitted version in the projection command. Run it before validating a PR opened before the pinned metadata requirement. If the merge is in progress, finish it with `git merge --continue`. Otherwise commit any regenerated changes. Push to the same branch and wait for the checks on the new revision.

## 6. Follow review and confirm publication

Open the PR's `market / validate-index` check and the `market / review-release` report for its **latest commit**. If index validation reports a stale table, sync with upstream, run `node tools/sync-readmes.mjs`, and commit and push the resulting tables. The reviewer treats the PR and release as untrusted data: it scans the PR title, description, and commit history and the changed releases' text and filenames with Gitleaks, including committed build output. It also verifies the tag, pinned commit, proof, manifest, and declared paths. It does not execute plugins, install dependencies, recheck unchanged releases, or prove a plugin or its binary media is safe.

`market / validate-index` is required for both manual and automatic merges. If it reports a missing Topic, have the plugin repository admin add `agh-plugin`, then push an updated PR branch or ask a market maintainer to rerun the check. Changing the Topic does not trigger CI by itself, and does not require a new release. If GitHub could not verify the Topic, rerun the check once access is restored.

`market / code-review` is an additional [behavioral report](../README.md#behavioral-code-review-report-only) for new or changed release code. It may give you file-and-line links to inspect. This report is not required for merging and may arrive after the PR has merged; the outcomes below refer to `market / review-release`, not `market / code-review`.

| Outcome or finding | What to do |
| --- | --- |
| `passed` | No findings from the configured checks. An eligible, up-to-date PR can be merged by the publisher when enabled; this is not a safety or installation guarantee. |
| `PUBLIC_SCOPE`, `PUBLIC_PROOF`, `PUBLIC_IDENTITY` | Check the package's owner scope, the authorized numeric ID, and the two-key proof in the exact tagged commit. If the PR opener is wrong, an authorized account must open the PR. If the proof or manifest needs changing, publish a new release. If only GitHub's account ID was unavailable to the reviewer, retry or ask a maintainer to investigate. |
| `TAG_MISSING`, `TAG_UNAVAILABLE`, `TAG_MISMATCH` | Check the public URL and the exact tag with step 3. Publish an absent tag for the intended release, or fix an incorrect index SHA to match the existing tag's commit. Do not retag. |
| `MANIFEST`, `ENTRY`, `LICENSE` | Check the indexed name and version, AGH declaration, tagged runtime files, and both license items. For release changes, publish a new version. |
| `PROVIDES_MISMATCH` | Verify the tag points to the intended commit. Remove the incorrect `provides` from the proposed new version and run the projection command from step 5. |
| `CAPABILITY_DECLARATION`, `PUBLIC_CAPABILITIES`, `CAPABILITY_REVIEW`, `INSTALL_HOOKS`, `RUNTIME_DEPENDENCIES`, `RUNTIME_APIS` | Fix an inaccurate declaration or ask for manual review of what the plugin actually needs. Do not omit a real capability to pass the check. |
| `PR_SECRET`, `RELEASE_SECRET` | Investigate privately. Revoke or rotate anything exposed before removing it from the proposed PR history and, for a release leak, submitting a clean new release. Deleting it in a later commit does not clean the old commit; the report does not show matched values. |
| `INVALID_INDEX`, `PR_UNAVAILABLE`, `PR_BINARY`, `COVERAGE`, `OPAQUE`, `SCAN_FAILED`, `LIMIT`, `INTERNAL` | Address the index error, unreadable PR data, or missing scan coverage in the report. Retry transient scanner or network failures, and split a batch with more than 12 changed releases. |

`needs-review`, `failed`, and `incomplete` never qualify for automatic merge. Handle the reported issue or seek maintainer review. The report is advisory; the [publisher](../README.md#unattended-review-merge-and-publish) runs a fresh review and GitHub still requires the index check on an up-to-date PR.

Once merged, the [English](../README.md#listed-plugins) and [Chinese](../README.zh-CN.md#已收录) README tables on `main` show the new name and version. There is no separate README PR. Follow the GitHub Actions Pages deployment and verify your new version in the [live catalog](https://agnesai-labs.github.io/agh-plugin-market/plugins.html) and [published index](https://agnesai-labs.github.io/agh-plugin-market/index.json). Then open **Plugins → Plugin marketplace** in AGH, select **Community** or **All sources**, search for your package, and choose **View** to inspect its declared types, AGH compatibility, Git commit time, and pinned commit (and use **Check installation** to verify the pinned commit). The local daemon syncs the market index in the background (about 10–30 seconds after startup and about every six hours). If the Pages index has the new version but AGH does not show it yet, the daemon may still be using its local cache; wait for synchronization and refresh the view. The UI refresh button rereads local state, not the remote index. Market listing enables discovery, not automatic installation or trust.

## Publish an update or remove a listing

For a plugin with a UI, use the [plugin UI guidance in step 1](#plugin-ui-before-submission) for the new version.

For an update, confirm the plugin repository still has the `agh-plugin` Topic, then repeat the release and account-authorization steps with a new stable version **strictly higher than every version currently listed for that package**. In the catalog data, change only its `versions` array and the matching pins in `plugins.txt`; keep the source URL line, row order, other fields, and other listings intact. Add a pin for the new version, with no `v` prefix and the full commit SHA. For example (replace the version and SHA with the real new values):

```text
# pin: https://github.com/Octo-Cat/agh-example 1.2.4 FULL_COMMIT_SHA
```

Copy the new version's `engines.agh` from its pinned root `package.json` as in step 4. If you replace an older entry, remove its old pin if present. If you keep an entry, preserve it unchanged even if it lacks `engines.agh`. Run step 5 for the new package version after you set its pin, then include the generated data and both README tables in the PR. Display-only edits to a plugin row do not qualify as automatic version updates.

To remove a listing, open a PR that removes its source URL, all its pins, and its index entry together. Follow step 5 to regenerate, validate, and include the README tables so the same PR removes both display rows. Explain the reason in the PR; removals require manual review and merge.
