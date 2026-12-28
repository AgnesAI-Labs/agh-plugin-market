import { existsSync, lstatSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { git, localRelease, readJsonBlob } from './local-releases.mjs'
import { aggregateUrl, releaseTag } from './market-sources.mjs'
import { dataPaths, initialCount, initialPlan, json, migrationFiles, pinsOf, planPath, readPlan } from './market-migrations.mjs'
import { canonicalRepository } from './public-submission.mjs'
import { readCatalogFile, validateCatalog, validateIndex } from './validate-index.mjs'

function checkOrigin(repo, url) {
  if (!lstatSync(repo).isDirectory() || git(repo, 'rev-parse', '--is-bare-repository') !== 'true' ||
      git(repo, 'remote', 'get-url', 'origin').replace(/\.git$/, '') !== url) {
    throw new Error(`${url}: expected a matching bare origin`)
  }
}

function checkRelease(repo, url, name, version, commit) {
  const tag = releaseTag(canonicalRepository(url), name, version)
  localRelease(repo, tag, name, commit)
  const marker = readJsonBlob(repo, commit, '.agh-plugin-factory.json')
  if (marker.managedBy !== 'agh-plugin-factory' || marker.packageName !== name || marker.version !== version) {
    throw new Error(`${name}: factory marker mismatch at ${commit}`)
  }
}

function plan(dir, previous) {
  const packages = []
  for (const row of previous.plugins) {
    const from = row.repository.url
    const repo = join(dir, basename(from))
    if (!canonicalRepository(from).startsWith('agnesai-labs/') || from === aggregateUrl || !existsSync(repo)) continue
    checkOrigin(repo, from)
    const versions = pinsOf(row)
    for (const { version, commit } of versions) {
      if (previous.pins.get(canonicalRepository(from))?.get(version) !== commit) {
        throw new Error(`${row.name}: expected a matching market pin`)
      }
      checkRelease(repo, from, row.name, version, commit)
    }
    packages.push({ name: row.name, from, versions })
  }
  const bytes = json({ format: 1, target: aggregateUrl, packages })
  readPlan(bytes)
  writeFileSync(planPath, bytes, { flag: 'wx' })
  console.log(`${planPath}: ${packages.length} candidate packages. Review the plan before switching any sources.`)
}

async function migrate(mode, dir, names) {
  if (!dir || (mode === 'plan' ? names.length : !['apply', 'rollback'].includes(mode) ||
      !names.length || new Set(names).size !== names.length)) {
    throw new Error('Usage: node tools/migrate-market.mjs plan SOURCES | apply AGGREGATE PACKAGE... | rollback SOURCES PACKAGE...')
  }
  await validateCatalog()
  const previous = validateIndex()
  if (mode === 'plan') return plan(dir, previous)
  const head = git('.', 'rev-parse', '--verify', 'HEAD')
  const trusted = readCatalogFile(planPath)
  if (names.length === 1 && names[0] === '--all') names = [...readPlan(trusted).keys()]
  if (git('.', 'ls-tree', head, '--', planPath)) {
    if (!trusted.equals(readCatalogFile(planPath, head))) throw new Error('migration allowlist must match HEAD')
  } else if (mode !== 'apply' || !initialPlan(trusted) || names.length !== initialCount) {
    throw new Error('review the migration allowlist separately')
  }
  const originals = new Map(dataPaths.map((path) => [path, readCatalogFile(path)]))
  const rollback = mode === 'rollback'
  const { files, selected } = migrationFiles(previous, (path) => path === planPath ? trusted : originals.get(path), names, rollback)
  for (const { name, release: { version, source } } of selected) {
    const repo = rollback ? join(dir, basename(source.url)) : dir
    if (rollback) checkOrigin(repo, source.url)
    checkRelease(repo, source.url, name, version, source.commit)
  }
  const tmp = mkdtempSync('.market-migration-')
  try {
    for (const [path, bytes] of files) {
      if (!readCatalogFile(path).equals(originals.get(path))) throw new Error(`${path} changed during migration`)
      writeFileSync(join(tmp, basename(path)), bytes, { mode: lstatSync(path).mode & 0o777 })
    }
    for (const path of files.keys()) renameSync(join(tmp, basename(path)), path)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  console.log(`${mode}: ${selected.length} releases. Review and validate the resulting data diff.`)
}

try {
  const [mode, dir, ...names] = process.argv.slice(2)
  await migrate(mode, dir && resolve(dir), names)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
