import { isUtf8 } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { fullSha, maxManifestBytes } from './release-metadata.mjs'

function bytes(repo, ...args) {
  return execFileSync('git', ['-C', repo, ...args], {
    maxBuffer: maxManifestBytes + 1, timeout: 15_000,
    env: { ...process.env, GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' },
  })
}
export const git = (repo, ...args) => bytes(repo, ...args).toString().trim()

export function readJsonBlob(repo, commit, path) {
  const [entry, file] = git(repo, 'ls-tree', '-l', commit, '--', path).split('\t')
  const match = /^100(?:644|755) blob ([0-9a-f]{40}) +([0-9]+)$/.exec(entry)
  if (!match || file !== path || Number(match[2]) > maxManifestBytes) {
    throw new Error(`${repo}: expected a regular root ${path} of up to 256 KiB`)
  }
  const data = bytes(repo, 'cat-file', 'blob', match[1])
  if (!isUtf8(data)) throw new Error(`${repo}: invalid UTF-8 in ${path}`)
  return JSON.parse(data)
}

export function localRelease(repo, tag, name, expected) {
  const commit = git(repo, 'rev-parse', '--verify', `refs/tags/${tag}^{commit}`)
  if (!fullSha.test(commit) || (expected && expected !== commit)) {
    throw new Error(`${repo}: tag ${tag} does not resolve to the pinned commit`)
  }
  const pkg = readJsonBlob(repo, commit, 'package.json')
  if ((name && pkg.name !== name) || tag.split('/').at(-1) !== `v${pkg.version}`) {
    throw new Error(`${repo}: tag ${tag} does not match package.json`)
  }
  return { pkg, commit }
}
