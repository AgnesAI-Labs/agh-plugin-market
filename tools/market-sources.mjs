import { canonicalRepository } from './public-submission.mjs'

export const aggregateUrl = 'https://github.com/AgnesAI-Labs/agh-plugins'
export const aggregateRepo = canonicalRepository(aggregateUrl)
export const stableVersion = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
export const packageName = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/

export function packagePath(name) {
  if (typeof name !== 'string' || name.length > 214 || !packageName.test(name) ||
      name.includes('..') || name.split('/').some((segment) => segment.endsWith('.') || segment.endsWith('.lock'))) {
    throw new Error('expected a safe full factory package name')
  }
  return `plugins/${name}`
}

export function releaseTag(repo, name, version) {
  if (typeof version !== 'string' || version.length > 128 || !stableVersion.test(version)) throw new Error('expected a stable version')
  return repo === aggregateRepo ? `${packagePath(name)}/v${version}` : `v${version}`
}

export function sourceKey(url, name, where) {
  const repo = canonicalRepository(url)
  if (!repo) throw new Error(`${where}: expected https://github.com/OWNER/REPO`)
  if (repo !== aggregateRepo) return repo
  if (url !== aggregateUrl) throw new Error(`${where}: use the exact factory repository URL`)
  return `${repo}#${packagePath(name)}`
}

export function parseSources(text) {
  const listings = new Map()
  const pins = new Map()
  const lines = text.split('\n').map((raw, i) => {
    const line = raw.trim()
    const pin = line.startsWith('# pin:')
    if (!line || (!pin && line.startsWith('#'))) return { raw }
    const where = `plugins.txt:${i + 1}`
    const [url, ...fields] = (pin ? line.slice(6).trim() : line).split(/\s+/)
    const name = url === aggregateUrl ? fields.shift() : undefined
    const key = sourceKey(url, name, where)
    const [version, commit] = fields
    if (pin) {
      if (fields.length !== 2 || !stableVersion.test(version) || !/^[0-9a-f]{40}$/.test(commit)) {
        throw new Error(`${where}: expected # pin: URL [FACTORY_PACKAGE] VERSION COMMIT`)
      }
      if (!pins.has(key)) pins.set(key, new Map())
      const releases = pins.get(key)
      if (releases.has(version)) throw new Error(`${where}: duplicate pin`)
      releases.set(version, commit)
    } else {
      if (fields.length) throw new Error(`${where}: unexpected fields after repository URL`)
      if (listings.has(key)) throw new Error(`${where}: duplicate repository or factory package`)
      listings.set(key, { url, name })
    }
    return { raw, key, url, version, commit }
  })
  for (const key of pins.keys()) {
    if (!listings.has(key)) throw new Error(`plugins.txt: pin does not match the index for ${key}`)
  }
  return { listings, pins, lines }
}
