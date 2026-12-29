import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { readCatalogFile, validateShowcases } from './validate-index.mjs'

test('showcases only accept localized examples with optional digest-bound gallery pairs for known plugins', () => {
  const example = { id: 'test', icon: 'code', zh: ['甲', '乙', '丙'], en: ['a', 'b', 'c'] }
  const verify = (rows) => validateShowcases(rows, new Set(['test']), readCatalogFile)
  verify([example])
  for (const rows of [null, [example, example], [{ ...example, id: 'official:test' }],
    [{ ...example, en: ['a'] }], [{ ...example, zh: [' ', 'b', 'c'] }],
    [{ ...example, url: 'http://example.org' }], [{ ...example, gallery: [{ thumb: '../', src: 'x' }] }]]) {
    assert.throws(() => verify(rows))
  }
  function check(bytes) {
    const hash = createHash('sha256').update(bytes).digest('hex')
    const row = { ...example, gallery: [{ thumb: hash, src: hash }] }
    validateShowcases([row], new Set(['test']), () => bytes)
  }
  const valid = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64')
  check(valid)
  const truncated = valid.subarray(0, 26)
  truncated.writeUInt32LE(truncated.length - 8, 4)
  for (const invalid of [Buffer.alloc(15), Buffer.from('RIFF\x04\0\0\0WEBP'), truncated]) {
    assert.throws(() => check(invalid), /WebP/)
  }
})
