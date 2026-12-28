import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { git, localRelease, readJsonBlob } from './local-releases.mjs'
import { releaseTag } from './market-sources.mjs'
import { canonicalRepository } from './public-submission.mjs'
import { manifestProvides, verifyReleaseMetadata } from './release-metadata.mjs'

// Only called for the exact reviewed import. Fetch public tags together instead
// of making 4+ anonymous REST requests per release. Never check out plugin code.
export function verifyInitialReleases(selected) {
  const groups = new Map()
  for (const { name, release } of selected) {
    const url = release.source.url
    const tag = releaseTag(canonicalRepository(url), name, release.version)
    if (!groups.has(url)) groups.set(url, [])
    groups.get(url).push({ name, release, tag })
  }
  for (const [url, entries] of groups) {
    const repo = mkdtempSync(join(tmpdir(), 'market-tags-'))
    const run = (...args) => execFileSync('git', ['-C', repo, '-c', 'core.hooksPath=/dev/null',
      '-c', 'credential.helper=', '-c', 'http.followRedirects=false', ...args], {
      timeout: 45_000, stdio: 'ignore',
      env: { PATH: process.env.PATH, GIT_ALLOW_PROTOCOL: 'https', GIT_TERMINAL_PROMPT: '0',
        GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
    })
    try {
      run('init', '--bare', '--template=', '--object-format=sha1')
      const refs = entries.map(({ tag }) => `refs/tags/${tag}:refs/tags/${tag}`)
      run('fetch', '--no-tags', '--depth=1', '--no-recurse-submodules', '--', url, ...refs)
      for (const { name, release, tag } of entries) {
        const { pkg, commit } = localRelease(repo, tag, name, release.source.commit)
        const marker = readJsonBlob(repo, commit, '.agh-plugin-factory.json')
        if (marker.managedBy !== 'agh-plugin-factory' || marker.packageName !== name || marker.version !== release.version) {
          throw new Error(`${name}: factory marker mismatch at ${commit}`)
        }
        verifyReleaseMetadata(name, release, {
          provides: manifestProvides(pkg, { name, version: release.version }),
          publishTimestamp: Number(git(repo, 'show', '-s', '--format=%ct', commit)),
          aghRange: pkg.engines?.agh,
        }, { newRelease: true })
      }
    } finally {
      rmSync(repo, { recursive: true, force: true })
    }
  }
}
