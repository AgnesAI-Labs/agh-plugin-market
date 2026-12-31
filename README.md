# AGH plugin market

English | [中文](README.zh-CN.md)

The official plugin market index of [Agnes Harness](https://github.com/AgnesAI-Labs/agnes-harness) (AGH). Community submissions use individual GitHub repositories. Only the controlled [factory repository](tools/factory-market.md) can host multiple catalog packages.

- `plugins.txt`: one source per line. Shared releases also identify their full package name.
- `docs/index.json`: the published index, served through GitHub Pages. AGH's **Plugins → Market** reads it.

## Manage featured plugins

On a branch in this repository, market maintainers edit only the top-level `metadata.featured` in [docs/index.json](docs/index.json). List distinct IDs in display order. Use the exact indexed `name` for a market plugin. For any built-in or official plugin, prefix its full package name with `official:`, for example `official:@agnes/browser`. Mix both sources freely. Clients skip unavailable host entries without promoting same-named packages from other sources. A missing or empty list means no featured plugins. Move entries to reorder, remove an entry to stop featuring it before delisting, or set `[]` to clear. There is no count limit. The existing 2 MiB index limit still applies.

Submit a separate PR to `main` for human review. After merge and Pages publication, refresh the market in an updated AGH client. Featured cards lead the default Discover view. Search, filters, personal favorites and installation permissions stay unchanged. Plugin manifests, listing submissions, automatic releases and external forks cannot set placement.

## Format

`index.json` follows format 1 of the DeepSeek Harness plugin market index (`packages/util/plugin-market-index` in DSH), so the same readers and validators apply. There are four AGH-specific differences:

- the engine requirement is `engines.agh` instead of `engines.dsh`;
- a package is a plugin when its `package.json` carries the `agnes` declaration, not `dsh.bundle`;
- a Git version `{ "type": "git", "url": U, "commit": C }` installs as `agh plugins add git:U#C`;
- locale keys are lowercase (`zh-cn`), as format 1 requires; AGH maps them to its own locale ids.

For new entries and versions, copy `agnes.provides` to the index's `provides` and copy `engines.agh` exactly from the pinned root `package.json`. Keep retained versions unchanged even if they lack `engines.agh`. Older versions without `provides` stay unclassified. `publishTimestamp` records Git committer time in seconds (`%ct`), not publication time.

Use `node tools/project-provides.mjs --write PACKAGE@VERSION` to fill in only `provides` for a submission. `node tools/build-index.mjs <dir-with-clones>` still rebuilds the index from local clones using the latest tag plus indexed and pinned releases for ordinary repositories, and explicit pins for shared packages. Fetch historical tags before rebuilding. Do not use the rebuild command for a submission or an existing version's metadata.

## List your plugin

### Submit a new public plugin

Follow the [public plugin submission guide](docs/submit-plugin.md) to prepare a release, open a market PR, and confirm publication. It also covers updates and removals.

If your new or updated plugin has a UI, see [how to choose and test it before submission](docs/submit-plugin.md#plugin-ui-before-submission).

Before opening a market PR for a new listing or version, add the `agh-plugin` Topic to the plugin repository. The required `market / validate-index` check verifies the Topic, then checks `provides`, `engines.agh`, and Git committer time against the exact public pin. The range records the author's compatibility declaration, not an installation or compatibility test. Unchanged versions are not fetched.

### Release review (report only)

Open the `market / review-release` report for the latest PR commit and check the findings. It scans the PR title, description, and proposed commit history for credentials, then checks added or updated indexed releases. It verifies the public release tag (`vX.Y.Z` for ordinary repositories, `plugins/PACKAGE/vX.Y.Z` for the factory) and pinned commit, checks public submission proof where required, checks the root manifest, declared entry files and assets, and scans text files (including committed build output) and filenames with Gitleaks. These static checks cannot establish that a plugin is safe: they do not run plugins, install dependencies, recheck unchanged releases, or prove that binary media is safe.

For automatic public admission, a plugin row's `capabilities` must be an empty object (`{}`). A package with no plugin rows does not need a capability declaration. A release requesting capabilities goes to manual review.

| Result | Next step |
| --- | --- |
| `passed` | No findings from the configured checks. Eligible PRs may be merged by the publisher below; this is not a safety or installation guarantee. |
| `needs-review` | A maintainer must assess the specific findings, such as licensing, declared capabilities, install hooks, runtime dependencies, or sensitive APIs. Being outside `AgnesAI-Labs` is not by itself a finding for a proven public submission. |
| `failed` | Fix the indicated release or PR issue and push a new revision. For potential credentials, verify privately and revoke or rotate anything exposed before cleaning the history and submitting a clean release. The report does not include matching values or raw scanner output. |
| `incomplete` | Fix missing access or scan coverage, or retry a scanner or network failure. If a batch exceeds 12 changed releases, split the PR. |

This report is independent and advisory: it only reports findings and does not write repository contents, approve, or merge PRs. The publisher runs its own fresh review rather than trusting this status.

### Behavioral code review (report only)

`market / code-review` links to a separate Semgrep report for the PR revision. It analyzes tracked JavaScript and TypeScript, including checked-in build output, in the exact tagged commits of new or changed listings. On updates it compares file contents with the previous indexed release. Initial rules look for sensitive data flowing into a network request and downloaded content flowing into execution. Findings explain the behavior to check and link to the pinned file and line when its path can be safely displayed.

These are signals for human review, not findings of malicious intent. The rules do not cover all languages, cross-file flows, runtime behavior, or ordinary correctness bugs. A report distinguishes unavailable or incomplete scans from no findings and from no applicable code. The job does not execute the plugin or install its dependencies. **The publisher neither waits for this report nor uses its result.** A PR may be merged under the existing rules before the report is available, even if the report later identifies a finding.

### Unattended review, merge, and publish

When enabled, **Market release publisher** runs after a successful PR index check and every ten minutes. Each audit selects at most one open, non-draft PR to `main`. The PR must change `docs/index.json` and may also change `plugins.txt` and the generated catalog tables in the two root READMEs. The publisher checks that the complete READMEs exactly match the base versions with only the expected table updates. Changes outside the generated tables, or to any other files, require a reviewed merge. These catalog changes can qualify:

- A single new public listing that follows the submission rules above. Any GitHub user authorized by the exact release's `agh.market.json` can submit it, including from a fork.
- A version update to an existing public listing in its repository-owner namespace that follows the pin and release-proof rules above, or a version update to an already indexed repository on the legacy allowlist in [`tools/publish-release.mjs`](tools/publish-release.mjs). The legacy allowlist includes `AgnesAI-Labs/agh-app-devboard`, `AgnesAI-Labs/agh-app-pharma-gmp`, and `AgnesAI-Labs/agh-app-aerospace-quality`.
- A presentation-only change from a branch in this repository (not a fork): only the catalog's top-level `title` or `description` may change, with no changes to plugin entries or `plugins.txt`.

Changes outside these categories, including historical metadata maintenance, require manual review and merge. The read-only audit uses trusted `main` code and runs fresh validation and release review against the current PR head. It never checks out or executes contributor code. Only `passed` can proceed; `needs-review`, `failed`, and `incomplete` never qualify for automatic merge.

An isolated merge job uses the repository's short-lived `GITHUB_TOKEN` and requests a merge for the audited commit only. It does not post approvals or bypass any rule: GitHub still requires a pull request and the strict `market / validate-index` check (the PR must be up to date). No GitHub App, PAT, organization administrator, or bypass actor is needed.

Generate the two README tables with `node tools/sync-readmes.mjs` from the market checkout and include them in the same PR as the catalog change. GitHub Actions checks both tables against the index. The tables update in the same merge; no separate README PR or credentials beyond your own GitHub account are needed. The [public index URL](https://agnesai-labs.github.io/agh-plugin-market/index.json) is unchanged.

**Market Pages** builds and uploads the site before a separate job deploys it and verifies the live index and catalog assets byte for byte against that artifact. Both manual and automatic publication share one lock from checkout through verification. If publication or verification fails after a merge, start a fresh **Actions → Market Pages → Run workflow** on `main`. Do not rerun only the deployment job, rerun the automatic publisher, or merge the PR again.

**Repository admin setup and controls**

1. Keep the `main` pull request rule and strict `market / validate-index` requirement with GitHub Actions as the check source. Do not add bypass actors. The publisher requires Pages to use **GitHub Actions** as its source.
2. On `main`, use **Market release publisher → Run workflow** with `dry_run` checked (the default). This runs the audit without merging or deploying, even with automatic publishing disabled.
3. Set the repository Actions variable `MARKET_PUBLISHER_ENABLED` to `true` to enable automatic merges or run manually with `dry_run` unchecked. Removing the variable or setting it to `false` disables new automatic merges, not Pages deployments from manual merges. To stop urgently, also cancel active publisher runs; cancellation does not undo a merge that already happened.
4. To roll back the deployment setup, disable the publisher and switch Pages back to **Deploy from a branch → `main` → `/docs`**, then verify the same public index URL. Branch-based publishing serves the index but does not generate the catalog HTML or legacy SVG assets. To undo a published catalog change, merge a revert PR through the normal checks and verify the resulting deployment.

**Maintaining the submission process.** Any PR that changes the contributor-facing format, steps, eligibility, checks, or README sync must update both the [English](docs/submit-plugin.md) and [Chinese](docs/submit-plugin.zh-CN.md) tutorials in the same PR. CI checks that tutorial edits are paired; reviewers must check that both guides describe the new behavior accurately. Catalog-only submissions and maintenance that does not change the contribution process do not need tutorial edits.

### Maintain historical plugin types

Start from current `main`. Run `node tools/project-provides.mjs --check --historical` to report missing fields or `node tools/project-provides.mjs --write --historical` to fill them from pinned Git objects. Only use `--historical` for existing releases. Factory releases always require the package tag. For ordinary repositories, if the exact release tag is missing or points elsewhere, the tool requires the pin to equal or be an ancestor of the listed repository's default branch tip.

Pass one or more `PACKAGE@VERSION` arguments to process a smaller batch. GitHub allows 60 unauthenticated REST requests per hour per IP, shared with other requests. A check exits unsuccessfully when it reports pending writes. If a selected version cannot be verified, the tool reports why and writes nothing. Retry or select a verifiable batch. Leave fields missing when there is no proof or no declaration.

Open an index-only PR for enrichment. Open a separate index-only PR to remove any mistakenly added `provides` fields. The required check traces each removal to an index-only enrichment on trusted `main` history. A maintainer must verify that evidence before merging. Neither type of PR qualifies for unattended publication or needs a Topic check.

Do not add or change `engines.agh` in a type-maintenance PR. Missing or invalid ranges do not block historical type maintenance or removal of a listing.

## Listed plugins

[Browse the live plugin catalog on GitHub Pages](https://agnesai-labs.github.io/agh-plugin-market/plugins.html).

<!-- market-catalog:start -->

| Plugin | Package | Latest stable version |
| --- | --- | --- |
| [DevBoard R&#38;D lifecycle workbench](https://github.com/AgnesAI-Labs/agh-app-devboard) | `@agnes-showcase/devboard` | `3.8.1` |
| [Sableleaf GMP Quality Hub](https://github.com/AgnesAI-Labs/agh-app-pharma-gmp) | `@agnes-showcase/pharma-gmp` | `1.2.6` |
| [Aerospace programme quality](https://github.com/AgnesAI-Labs/agh-app-aerospace-quality) | `@agnes-showcase/aerospace-quality` | `1.1.5` |
| [DingTalk channel](https://github.com/yuzigewmy/agh-plugin-dingtalk) | `@yuzigewmy/channel-dingtalk` | `0.3.13` |
| [Feishu channel](https://github.com/yuzigewmy/agh-plugin-feishu) | `@yuzigewmy/channel-feishu` | `0.1.13` |
| [WeChat channel](https://github.com/yuzigewmy/agh-plugin-wechat) | `@yuzigewmy/channel-wechat` | `0.1.8` |
| [Shared Engineering Memory](https://github.com/wblxr408/agh-engineering-memory) | `@wblxr408/engineering-memory` | `0.2.0` |
| [Agnes startup animation](https://github.com/wblxr408/agh-plugin-startup-animation) | `@wblxr408/startup-animation` | `0.4.0` |
| [Knowledge Atlas](https://github.com/wblxr408/agh-plugin-knowledge-graph) | `@wblxr408/knowledge-graph` | `2.0.0` |
| [Qualitative Research](https://github.com/wblxr408/agh-plugin-qualitative-research) | `@wblxr408/qualitative-research` | `0.6.1` |
| [Agnes Harness Mountain Gate](https://github.com/wblxr408/agh-mountain-gate) | `@wblxr408/mountain-gate` | `2.0.0` |
| [Document Reconciliation](https://github.com/wblxr408/agh-plugin-messy-etl) | `@wblxr408/messy-etl` | `1.0.1` |
| [LLM Career Map](https://github.com/wblxr408/agh-plugin-career-map) | `@wblxr408/career-map` | `1.0.0` |
| [ADRS Research Desk](https://github.com/wblxr408/agh-plugin-adrs) | `@wblxr408/adrs` | `1.0.0` |
| [ContextRail Evidence Handoff](https://github.com/wblxr408/agh-plugin-contextrail) | `@wblxr408/contextrail` | `1.0.0` |
| [SubmitFlow Job Tracker](https://github.com/wblxr408/agh-plugin-submitflow) | `@wblxr408/submitflow` | `1.0.0` |
| [Troubleshooting Skill Distiller](https://github.com/wblxr408/agh-plugin-field-distiller) | `@wblxr408/field-distiller` | `1.0.0` |
| [Research Workflows](https://github.com/wblxr408/agh-plugin-research-workflows) | `@wblxr408/research-workflows` | `1.0.0` |
| [Learning Card Workflow](https://github.com/wblxr408/agh-plugin-learning-card-workflow) | `@wblxr408/learning-card-workflow` | `1.0.0` |
| [Project Delivery Workflows](https://github.com/wblxr408/agh-plugin-delivery-workflows) | `@wblxr408/delivery-workflows` | `1.0.0` |
| [BugHunter Defensive Code Review](https://github.com/wblxr408/agh-plugin-bughunter-code-review) | `@wblxr408/bughunter-code-review` | `1.0.0` |
| [ARTEX Audit Evidence Review](https://github.com/wblxr408/agh-plugin-artex-evidence-review) | `@wblxr408/artex-evidence-review` | `1.0.0` |
| [Video Editing Studio](https://github.com/wblxr408/agh-video-editing-studio) | `@wblxr408/video-editing-studio` | `2.0.0` |
| [Reactive Resume](https://github.com/yuhe520521/agh-plugin-reactive-resume) | `@yuhe520521/reactive-resume` | `0.2.0` |
| [BugX Autonomous Code Review](https://github.com/Bencibr/agh-plugin-bugx) | `@bencibr/bugx` | `0.1.4` |
| [ClipNote](https://github.com/gulimaoxkxin/clipnote-browser-extension) | `@gulimaoxkxin/clipnote` | `1.1.5` |
| [AGH Post&#45;training](https://github.com/AgnesAI-Labs/agh-app-posttrain) | `@agh/posttrain-plugin` | `0.24.4` |
| [&#64;tencentcloud&#47;tmeet](https://github.com/AgnesAI-Labs/agh-plugins) | `@tencentcloud/tmeet` | `1.1.5` |
| [&#64;mnemon&#45;dev&#47;agh&#45;mnemon](https://github.com/AgnesAI-Labs/agh-plugins) | `@mnemon-dev/agh-mnemon` | `0.1.0` |
| [&#64;anysearch&#47;anysearch&#45;dsh](https://github.com/AgnesAI-Labs/agh-plugins) | `@anysearch/anysearch-dsh` | `0.2.0` |
| [&#64;open&#45;pets&#47;agent&#45;events](https://github.com/AgnesAI-Labs/agh-plugins) | `@open-pets/agent-events` | `5.0.0` |
| [bloomtutor&#45;dsh](https://github.com/AgnesAI-Labs/agh-plugins) | `bloomtutor-dsh` | `0.1.0` |
| [huashu&#45;excel](https://github.com/AgnesAI-Labs/agh-plugins) | `huashu-excel` | `1.1.0` |
| [de&#45;anthropocentric&#45;research&#45;engine](https://github.com/AgnesAI-Labs/agh-plugins) | `de-anthropocentric-research-engine` | `4.0.1` |
| [Agnes Desktop Pet](https://github.com/wblxr408/agh-desktop-pet) | `@wblxr408/desktop-pet` | `0.1.3` |
| [&#64;leozhang325&#47;ddtcorex&#45;maestro&#45;skills](https://github.com/leozhang325/agh-ddtcorex-maestro-skills) | `@leozhang325/ddtcorex-maestro-skills` | `5.2.0` |
| [&#64;yuhe520521&#47;connect&#45;workbuddy](https://github.com/yuhe520521/agh-connect-workbuddy) | `@yuhe520521/connect-workbuddy` | `1.0.0` |
| [WeCom channel](https://github.com/yuzigewmy/agh-plugin-wecom) | `@yuzigewmy/channel-wecom` | `0.1.2` |
| [&#64;titanwings&#47;distilly](https://github.com/AgnesAI-Labs/agh-plugins) | `@titanwings/distilly` | `1.0.0` |
| [&#64;wxg&#45;prc&#45;cpg&#47;browser&#45;skill&#45;agh&#45;plugin](https://github.com/AgnesAI-Labs/agh-plugins) | `@wxg-prc-cpg/browser-skill-agh-plugin` | `0.7.0` |
| [&#64;aerovato&#47;operator&#45;claude&#45;code](https://github.com/AgnesAI-Labs/agh-plugins) | `@aerovato/operator-claude-code` | `0.4.0` |
| [&#64;lencx&#47;minke&#45;harness&#45;overlay](https://github.com/AgnesAI-Labs/agh-plugins) | `@lencx/minke-harness-overlay` | `0.11.0` |
| [aegis](https://github.com/AgnesAI-Labs/agh-plugins) | `aegis` | `2.18.0` |
| [WeKnora Knowledge Base](https://github.com/Onetaway/agh-weknora) | `@wxg-prc-cpg/agh-weknora` | `0.1.1` |
| [Next AI Draw&#46;io](https://github.com/Onetaway/agh-mcp-server) | `@next-ai-drawio/agh-mcp-server` | `0.4.16` |
| [AgentMemory](https://github.com/Onetaway/agh) | `@agentmemory/agh` | `0.9.38` |
| [Eval Agent Workbench](https://github.com/wufangyong12138/agh-eval-plugin) | `@wufangyong12138/eval-workbench` | `1.3.7` |
| [AGH CI&#47;CD](https://github.com/zhiFangCloud/agh-cicd-plugin) | `@zhifangcloud/agh-cicd-plugin` | `1.0.33` |
| [tydora](https://github.com/AgnesAI-Labs/agh-plugins) | `tydora` | `0.3.7` |
| [&#64;agh&#45;plugin&#45;hub&#47;registry](https://github.com/AgnesAI-Labs/agh-plugins) | `@agh-plugin-hub/registry` | `0.5.0` |
| [agh&#45;startup&#45;secret](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-startup-secret` | `1.5.2` |
| [agh&#45;prompt&#45;coach](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-prompt-coach` | `0.4.29` |
| [agh&#45;find&#45;plugin](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-find-plugin` | `0.4.0` |
| [agh&#45;xdpool](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-xdpool` | `3.6.0` |
| [&#64;aerovato&#47;operator&#45;codex](https://github.com/AgnesAI-Labs/agh-plugins) | `@aerovato/operator-codex` | `0.6.1` |
| [&#64;omagents&#47;omagents&#45;codex](https://github.com/AgnesAI-Labs/agh-plugins) | `@omagents/omagents-codex` | `0.25.4` |
| [awesome&#45;gaussian&#45;skills](https://github.com/AgnesAI-Labs/agh-plugins) | `awesome-gaussian-skills` | `0.9.12` |
| [Skypilot](https://github.com/yuzigewmy/skypilot) | `@yuzigewmy/skypilot` | `0.1.2` |
| [AGH PAA · Inference Optimization](https://github.com/AgnesAI-Labs/agh-paa-plugin) | `@agh/paa-plugin` | `0.27.1` |
| [agh&#45;pentester](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-pentester` | `10.12.0` |
| [agh&#45;super&#45;kanban](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-super-kanban` | `0.13.1` |
| [agh&#45;engramory](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-engramory` | `2.2.2` |
| [terrain](https://github.com/AgnesAI-Labs/agh-plugins) | `terrain` | `0.9.7` |
| [agh&#45;research&#45;report](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-research-report` | `0.5.8` |
| [&#64;ayanehana&#47;agh&#45;reasoning&#45;effort](https://github.com/AgnesAI-Labs/agh-plugins) | `@ayanehana/agh-reasoning-effort` | `1.0.2` |
| [agh&#45;config&#45;manager](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-config-manager` | `0.18.0` |
| [&#64;mengbot&#47;mem](https://github.com/AgnesAI-Labs/agh-plugins) | `@mengbot/mem` | `0.61.27` |
| [agh&#45;notify&#45;me](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-notify-me` | `1.28.17` |
| [agh&#45;bloom&#45;theme](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-bloom-theme` | `0.35.0` |
| [&#64;agh&#45;plugin&#45;hub&#47;schemas](https://github.com/AgnesAI-Labs/agh-plugins) | `@agh-plugin-hub/schemas` | `0.5.0` |
| [agh&#45;liketavern](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-liketavern` | `0.7.0` |
| [agh&#45;status&#45;rotator](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-status-rotator` | `0.39.0` |
| [&#64;open&#45;pets&#47;claude](https://github.com/AgnesAI-Labs/agh-plugins) | `@open-pets/claude` | `5.0.0` |
| [&#64;michengai&#47;agh&#45;agency&#45;agents](https://github.com/AgnesAI-Labs/agh-plugins) | `@michengai/agh-agency-agents` | `1.6.1` |
| [&#64;vibeinging&#47;agh&#45;canvas&#45;tools](https://github.com/AgnesAI-Labs/agh-plugins) | `@vibeinging/agh-canvas-tools` | `0.0.1` |
| [&#64;michengai&#47;agh&#45;archive&#45;manager](https://github.com/AgnesAI-Labs/agh-plugins) | `@michengai/agh-archive-manager` | `1.10.3` |
| [agh&#45;craft&#45;anything](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-craft-anything` | `0.7.3` |
| [&#64;michengai&#47;agh&#45;skills&#45;manager](https://github.com/AgnesAI-Labs/agh-plugins) | `@michengai/agh-skills-manager` | `1.5.19` |
| [agh&#45;reverse&#45;skill](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-reverse-skill` | `1.2.2` |
| [agh&#45;claude&#45;style](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-claude-style` | `0.23.4` |
| [agh&#45;campaign&#45;memory](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-campaign-memory` | `1.2.0` |
| [agh&#45;remote&#45;engine](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-remote-engine` | `0.1.0` |
| [agh&#45;free&#45;search&#45;research&#45;deepresearch](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-free-search-research-deepresearch` | `0.1.0` |
| [100x&#45;engineer&#45;skill](https://github.com/AgnesAI-Labs/agh-plugins) | `100x-engineer-skill` | `0.2.1` |
| [helloagents](https://github.com/AgnesAI-Labs/agh-plugins) | `helloagents` | `3.1.9` |
| [&#64;mebular&#47;agh&#45;plugin](https://github.com/AgnesAI-Labs/agh-plugins) | `@mebular/agh-plugin` | `0.3.9` |
| [managed&#45;agents](https://github.com/AgnesAI-Labs/agh-plugins) | `managed-agents` | `0.3.8` |
| [google&#45;trends&#45;for&#45;agent](https://github.com/AgnesAI-Labs/agh-plugins) | `google-trends-for-agent` | `0.2.69` |
| [agh&#45;computer&#45;use&#45;win](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-computer-use-win` | `0.7.1` |
| [deeptide](https://github.com/AgnesAI-Labs/agh-plugins) | `deeptide` | `0.11.8` |
| [&#64;yunmiao&#47;studymate](https://github.com/AgnesAI-Labs/agh-plugins) | `@yunmiao/studymate` | `2.2.0` |
| [dingtalk&#45;message](https://github.com/AgnesAI-Labs/agh-plugins) | `dingtalk-message` | `0.3.0` |
| [&#64;xmanrui&#47;agh&#45;im](https://github.com/AgnesAI-Labs/agh-plugins) | `@xmanrui/agh-im` | `5.16.1` |
| [agh&#45;better&#45;sidebar](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-better-sidebar` | `0.37.0` |
| [&#64;xiaoso&#47;agh&#45;workflow&#45;lite](https://github.com/AgnesAI-Labs/agh-plugins) | `@xiaoso/agh-workflow-lite` | `0.16.2` |
| [agh&#45;vision&#45;router](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-vision-router` | `3.8.0` |
| [agh&#45;industry&#45;research](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-industry-research` | `0.3.44` |
| [&#64;michengai&#47;agh&#45;codex&#45;suite&#45;installer](https://github.com/AgnesAI-Labs/agh-plugins) | `@michengai/agh-codex-suite-installer` | `1.0.140` |
| [agh&#45;game&#45;material&#45;master](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-game-material-master` | `0.13.1` |
| [agh&#45;prompt](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-prompt` | `0.4.41` |
| [agh&#45;mcp&#45;apps&#45;host](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-mcp-apps-host` | `0.2.0` |
| [agh&#45;claude&#45;preset](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-claude-preset` | `1.0.4` |
| [agh&#45;oil&#45;creator](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-oil-creator` | `0.2.1` |
| [&#64;runzhliu&#47;agh&#45;alertmanager](https://github.com/AgnesAI-Labs/agh-plugins) | `@runzhliu/agh-alertmanager` | `0.1.0` |
| [agh&#45;token&#45;monitor](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-token-monitor` | `0.1.0` |
| [perfect&#45;web&#45;clone](https://github.com/AgnesAI-Labs/agh-plugins) | `perfect-web-clone` | `3.0.0` |
| [agh&#45;agent&#45;compare](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-agent-compare` | `4.1.0` |
| [agh&#45;live&#45;compact](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-live-compact` | `1.1.22` |
| [agh&#45;at&#45;file](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-at-file` | `0.7.0` |
| [pi&#45;working&#45;activity](https://github.com/AgnesAI-Labs/agh-plugins) | `pi-working-activity` | `1.10.0` |
| [agh&#45;world&#45;core](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-world-core` | `0.9.1` |
| [agh&#45;x&#45;context&#45;menu](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-x-context-menu` | `0.1.2` |
| [agh&#45;see&#45;now](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-see-now` | `0.4.2` |
| [&#64;ljwei&#45;stak&#47;agh&#45;model&#45;router](https://github.com/AgnesAI-Labs/agh-plugins) | `@ljwei-stak/agh-model-router` | `0.87.2` |
| [&#64;mars&#45;sea&#47;agh&#45;commandcode&#45;provider](https://github.com/AgnesAI-Labs/agh-plugins) | `@mars-sea/agh-commandcode-provider` | `0.21.7` |
| [&#64;momasiku&#47;agh&#45;pilot](https://github.com/AgnesAI-Labs/agh-plugins) | `@momasiku/agh-pilot` | `0.7.9` |
| [&#64;liustack&#47;modsearch](https://github.com/AgnesAI-Labs/agh-plugins) | `@liustack/modsearch` | `5.10.18` |
| [agh&#45;bili&#45;humanism](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-bili-humanism` | `1.11.6` |
| [agh&#45;uumit&#45;remote](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-uumit-remote` | `0.2.2` |
| [agh&#45;dl&#45;server](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-dl-server` | `0.10.9` |
| [&#64;model&#45;go&#47;agh&#45;modelgo&#45;provider](https://github.com/AgnesAI-Labs/agh-plugins) | `@model-go/agh-modelgo-provider` | `0.10.0` |
| [&#64;agentrq&#47;agh&#45;plugin&#45;agentrq](https://github.com/AgnesAI-Labs/agh-plugins) | `@agentrq/agh-plugin-agentrq` | `0.2.8` |
| [&#64;agh&#45;android&#47;agh&#45;android&#45;bridge](https://github.com/AgnesAI-Labs/agh-plugins) | `@agh-android/agh-android-bridge` | `0.3.0` |
| [agh&#45;coding&#45;tools&#45;mcp](https://github.com/AgnesAI-Labs/agh-plugins) | `agh-coding-tools-mcp` | `0.1.0` |
| [&#64;linxin666&#47;agh&#45;client&#45;ui&#45;task&#45;board&#45;github](https://github.com/AgnesAI-Labs/agh-plugins) | `@linxin666/agh-client-ui-task-board-github` | `0.4.45` |

<!-- market-catalog:end -->
