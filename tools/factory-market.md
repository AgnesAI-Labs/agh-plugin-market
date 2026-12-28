# 工厂插件市场维护

普通投稿仍遵循[投稿指南](../docs/submit-plugin.zh-CN.md)，每仓一包，使用 `vX.Y.Z`。仅允许 `https://github.com/AgnesAI-Labs/agh-plugins` 按完整包名区分多个包。每个总仓包在 `plugins.txt` 里有一行来源，每个在架版本保留一行 pin。示例中的 SHA 要替换为真实的 40 位小写提交 SHA。

```text
https://github.com/AgnesAI-Labs/agh-plugins @example/tool
# pin: https://github.com/AgnesAI-Labs/agh-plugins @example/tool 1.2.3 <SHA>
```

目录为 `plugins/@example/tool`，标签为 `plugins/@example/tool/v1.2.3`。包名各段禁止连续点、尾点和 `.lock` 后缀。发版提交的根目录必须直接包含该包的清单与文件。format 1 的 `repository.url` 和各版本 `source.url` 均填总仓根 URL，`source.commit` 填标签解析到的提交。双语 README 的链接保留仓库根地址，网页目录链接所选版本的包标签。更新时沿用原位置，版本从新到旧排列，保留本包历史版本及其 pin，也保留其他包及其 pin。

## 先独立审核工具和清单

在干净的市场仓库副本根目录使用 Node 24。先让市场校验、发布审查、代码审查和页面工具进入受信任的基线。随后单独生成清单。

```sh
node tools/migrate-market.mjs plan /path/to/sources
```

`sources/<原仓名>` 是已拉取版本标签的本地 bare 仓库，origin 使用与市场一致的 HTTPS 地址（可带 `.git`）。仅选择市场中已列出、属于 AgnesAI-Labs、且目录存在的候选。命令核验 origin、原版本标签、原 SHA、根 `package.json` 与 `.agh-plugin-factory.json` 的归属和版本。候选有冲突或缺少 pin 会中断。缺目录的条目会跳过，务必对照独立盘点核实覆盖范围。

命令只新建 `market-migrations.json`，不覆盖已有清单。文件记录目标、每个完整包名、原 URL 与全部在架版本及 SHA。标记和源地址不足以证明发布权，维护者还需核实工厂记录、许可、历史公开范围、导入结果和各独立标签。清单单独审核，基线合入后方可分批迁移。PR 校验仅读取基线清单授权，清单变更不能混入数据批次。

## 分批切换与回退

一次传入一或多个完整包名，最多 6 个在架版本。先在副本演练，切换与回退分别审核。下例的工具均只操作本地文件。

```sh
node tools/migrate-market.mjs apply /path/to/agh-plugins @example/tool
node tools/validate-index.mjs
git diff -- plugins.txt docs/index.json README.md README.zh-CN.md
```

`apply` 从总仓本地 Git 仓核验每个目标标签和固定提交。命令按当前数据生成四个文件，保留顺序和版本集合。只有与原仓地址相同的 homepage 一起替换。校验时按可信基线重建预期内容，拒绝夹带字段、版本、模式或其他文件改动。每批通过复核后再从更新过的基线继续。不要用 `build-index.mjs` 迁移，它会重新生成市场元数据。

```sh
node tools/migrate-market.mjs rollback /path/to/sources @example/tool
node tools/validate-index.mjs
```

回退先核验原 bare 仓的标签和清单。新包、已增删版本或 SHA 不再一致的包必须另做评估。保留旧仓和新标签，确认既有安装和锁定记录仍可读取。写入前会暂存四份文件，跨文件替换无法保证断电时的原子性。若命令意外中断，在干净副本从同一基线重新演练。

无参数校验仅验证本地结构和表格。真实 PR 从可信基线运行 `node tools/validate-index.mjs BASE_SHA HEAD_SHA`，另核验目标仓公开 Topic、精确标签、根清单、能力声明、兼容范围和提交时间。发布审查与代码审查仍对变更的发布提交执行扫描。总仓新包、更新、换源与回退均需人工审核，不进入自动合并。正式切换前还需验证远程按 SHA 获取、各受支持客户端安装、更新和回退。

本地回归使用 `node --test tools/*.test.mjs`，其中 GitHub API 和扫描器使用隔离测试替身。
