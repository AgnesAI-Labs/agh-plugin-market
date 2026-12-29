#!/usr/bin/env node
// Build docs/index.json (plugin market index format 1, AGH flavour) from local clones of the repos in plugins.txt.
//   node tools/build-index.mjs <dir-with-clones>
// Use per-package pins for shared releases. Never substitute a newer tag for a migrated version.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { git, localRelease } from './local-releases.mjs'
import { aggregateRepo, parseSources, releaseTag, stableVersion } from './market-sources.mjs'
import { publicRepository } from './public-submission.mjs'
import { manifestProvides, newerRelease, validAghRange, validTimestamp } from './release-metadata.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dir = process.argv[2]
if (!dir) {
  console.error('usage: build-index.mjs <dir-with-clones>')
  process.exit(2)
}
const text = (value, locales, key) => {
  const zh = locales?.['zh-CN']?.[key]
  return zh ? { en: value, 'zh-cn': zh } : value
}

const indexPath = join(root, 'docs/index.json')
const previous = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {}
const history = new Map((previous.plugins ?? []).map(p => [p.repository?.url, p]))
const { listings, pins } = parseSources(readFileSync(join(root, 'plugins.txt'), 'utf8'))
const plugins = [...listings].map(([key, { url, name }]) => {
  const repo = join(dir, url.split('/').pop())
  const releases = name ? [...(pins.get(key) ?? [])].map(([version, sha]) =>
    localRelease(repo, releaseTag(aggregateRepo, name, version), name, sha)) : []
  if (!name) {
    const tag = git(repo, 'tag', '--list', 'v*', '--sort=-v:refname').split('\n')[0]
    if (!stableVersion.test(tag.slice(1))) throw new Error(`${url}: expected a stable vX.Y.Z release tag`)
    // A rebuild can discover a new tag, but it cannot silently repoint or drop indexed versions.
    const prior = history.get(url)
    const expected = new Map(pins.get(key))
    for (const { version, source } of prior?.versions ?? []) {
      if (!stableVersion.test(version) || source.url !== url || !/^[a-f0-9]{40}$/.test(source.commit) ||
          (expected.has(version) && expected.get(version) !== source.commit)) {
        throw new Error(`${url}: invalid or conflicting pin for ${version}`)
      }
      expected.set(version, source.commit)
    }
    const latest = localRelease(repo, tag, prior?.name, expected.get(tag.slice(1)))
    releases.push(latest)
    expected.delete(tag.slice(1))
    for (const [version, commit] of expected) {
      releases.push(localRelease(repo, `v${version}`, latest.pkg.name, commit))
    }
  }
  if (!releases.length) throw new Error(`${name}: missing factory pin`)
  releases.sort((a, b) => newerRelease(a.pkg.version, b.pkg.version) ? -1 : 1)
  const { pkg } = releases[0]
  const versions = releases.map(({ pkg, commit }) => {
    if (!pkg.agnes) throw new Error(`${url}: package.json has no agnes declaration`)
    const provides = manifestProvides(pkg, { name: pkg.name, version: pkg.version })
    const publishTimestamp = Number(git(repo, 'show', '-s', '--no-show-signature', '--no-notes', '--format=%ct', commit))
    if (!validTimestamp(publishTimestamp)) throw new Error(`${url}: invalid Git committer time`)
    const agh = pkg.engines?.agh
    if (agh !== undefined && !validAghRange(agh)) throw new Error(`${url}: unsupported engines.agh range`)
    return {
      version: pkg.version, publishTimestamp, source: { type: 'git', url, commit },
      engines: agh === undefined ? {} : { agh },
      ...(provides !== undefined && { provides }),
    }
  })
  const meta = pkg.agnes.metadata ?? {}
  return {
    name: pkg.name,
    ...(meta.displayName && { title: text(meta.displayName, meta.locales, 'displayName') }),
    ...(meta.summary && { description: text(meta.summary, meta.locales, 'summary') }),
    author: publicRepository(pkg.name, url) ? url.split('/')[3] :
      (typeof pkg.author === 'string' ? pkg.author : pkg.author?.name) || 'AgnesAI Labs',
    homepage: url,
    repository: { url },
    metadata: { keywords: pkg.keywords ?? [], labels: [], sortKeys: {} },
    versions,
  }
})

// Editorial placement belongs to the market, never to a submitted package manifest.
const { featured, showcases } = previous.metadata ?? {}
const index = {
  format: 1,
  title: { en: 'Agnes Harness official plugins', 'zh-cn': 'Agnes Harness 官方插件' },
  description: { en: 'Official AGH plugins.', 'zh-cn': 'AGH 官方插件。' },
  metadata: { categories: {}, labels: {}, featured, showcases, sortKeys: {} },
  plugins,
}
mkdirSync(join(root, 'docs'), { recursive: true })
writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`)
console.log(`docs/index.json: ${plugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
