import { createHash } from 'node:crypto'
import { isDeepStrictEqual as equal } from 'node:util'
import { indexTokens } from './index-provides.mjs'
import { canonicalRepository } from './public-submission.mjs'
import { aggregateRepo, aggregateUrl, packagePath, sourceKey, stableVersion } from './market-sources.mjs'
import { fullSha } from './release-metadata.mjs'
import { readmeLocales, replaceReadmeTable } from './readme-tables.mjs'

export const planPath = 'market-migrations.json'
export const dataPaths = ['plugins.txt', 'docs/index.json', ...Object.keys(readmeLocales)]
export const json = (value) => JSON.stringify(value, null, 2) + '\n'
export const pinsOf = (row) => row.versions.map(({ version, source }) => ({ version, commit: source.commit }))

// Exact bytes of the initial reviewed plan (see factory-market.md). Neither
// the candidate branch nor a future larger plan can raise the ordinary limit.
export const initialCount = 21
export function initialPlan(bytes) {
  return createHash('sha256').update(bytes).digest('hex') ===
    '1ec5d8276d21f2f730d77e63ea361cd3eb7aac827cf4c8076267ea829230fbb7'
}

// Report-only scanners must cover the same set on the way in and out.
export function reviewLimit(candidates, normal, loadPlan) {
  if (candidates?.length !== initialCount) return normal
  try {
    const bytes = loadPlan()
    if (!initialPlan(bytes)) return normal
    const mappings = readPlan(bytes)
    for (const { name, url, version, tagVersion, commit } of candidates) {
      const row = mappings.get(name)
      if (!row || (url !== aggregateUrl && url !== row.from) ||
          !equal(row.versions, [{ version: version ?? tagVersion, commit }])) return normal
      mappings.delete(name)
    }
    if (!mappings.size) return initialCount
  } catch { /* Missing or invalid plans never increase the review budget. */ }
  return normal
}

export function readPlan(bytes) {
  const plan = JSON.parse(bytes)
  const packages = new Map()
  const repos = new Set()
  if (plan.format !== 1 || plan.target !== aggregateUrl || !Array.isArray(plan.packages) || !plan.packages.length) {
    throw new Error('invalid factory migration allowlist')
  }
  for (const { name, from, versions } of plan.packages) {
    packagePath(name)
    const repo = canonicalRepository(from)
    if (!repo?.startsWith('agnesai-labs/') || repo === aggregateRepo || repos.has(repo) || packages.has(name) ||
        !Array.isArray(versions) || !versions.length || new Set(versions.map((v) => v.version)).size !== versions.length ||
        versions.some(({ version, commit }) => typeof version !== 'string' || !stableVersion.test(version) ||
          typeof commit !== 'string' || !fullSha.test(commit))) throw new Error(`${name}: invalid migration mapping`)
    repos.add(repo)
    packages.set(name, { name, from, versions })
  }
  if (json({ format: 1, target: aggregateUrl, packages: [...packages.values()] }) !== bytes.toString()) {
    throw new Error('expected the generated migration allowlist without extra fields')
  }
  return packages
}

// The catalog may contain compact arrays from project-provides. Preserve all
// whitespace and change only the URL literals selected by the trusted plan.
function rewriteUrls({ index, text }, updated) {
  const before = indexTokens(JSON.stringify(index))
  const after = indexTokens(JSON.stringify(updated))
  let output = ''
  let cursor = 0
  for (const token of indexTokens(text)) {
    const original = before.next().value?.[0]
    const replacement = after.next().value?.[0]
    if (token[0] !== original || !replacement) throw new Error('unexpected baseline index token')
    if (original === replacement) continue
    output += text.slice(cursor, token.index) + replacement
    cursor = token.index + original.length
  }
  if (!before.next().done || !after.next().done) throw new Error('incomplete index migration')
  return output + text.slice(cursor)
}

// Regenerate every allowed byte from trusted inputs. A migration cannot edit a
// release, reorder listings, mix directions, or carry an unrelated submission.
export function migrationFiles(previous, read, names, rollback) {
  const bytes = read(planPath)
  const mappings = readPlan(bytes)
  const index = structuredClone(previous.index)
  const replacements = new Map()
  const selected = []
  for (const name of names) {
    const mapping = mappings.get(name)
    const row = index.plugins.find((row) => row.name === name)
    if (!mapping || !row || !equal(mapping.versions, pinsOf(row))) throw new Error(`${name}: no exact trusted migration mapping`)
    const before = rollback ? aggregateUrl : mapping.from
    const after = rollback ? mapping.from : aggregateUrl
    const key = sourceKey(before, name, planPath)
    if (row.repository.url !== before || row.versions.some(({ source, version }) =>
      source.url !== before || previous.pins.get(key)?.get(version) !== source.commit)) {
      throw new Error(`${name}: expected the original source and a pin for every listed version`)
    }
    if (previous.entries.has(sourceKey(after, name, planPath))) throw new Error(`${name}: destination already listed`)
    replacements.set(key, { before, listing: rollback ? after : `${after} ${name}` })
    row.repository.url = after
    if (row.homepage === before) row.homepage = after
    for (const release of row.versions) {
      release.source.url = after
      selected.push({ name, release })
    }
  }
  if (!selected.length || (selected.length > 6 && !(selected.length === initialCount && initialPlan(bytes)))) {
    throw new Error('migrate 1–6 releases or the complete reviewed initial plan')
  }
  const sources = previous.lines.map(({ raw, key, url, version, commit }) => {
    const replacement = replacements.get(key)
    if (!replacement) return raw
    const original = rollback ? `${url} ${previous.entries.get(key).name}` : url
    const expected = version ? `# pin: ${original} ${version} ${commit}` : original
    if (replacement.before !== url || raw !== expected) throw new Error(`${url}: expected exact URL from allowlist`)
    return version ? `# pin: ${replacement.listing} ${version} ${commit}` : replacement.listing
  }).join('\n')
  const files = new Map([['plugins.txt', Buffer.from(sources)], ['docs/index.json', Buffer.from(rewriteUrls(previous, index))]])
  for (const path of Object.keys(readmeLocales)) files.set(path, replaceReadmeTable(path, read(path), index.plugins))
  for (const [path, bytes] of files) if (bytes.length > 2 * 1024 * 1024) throw new Error(`${path}: exceeds 2 MiB`)
  return { files, selected }
}
