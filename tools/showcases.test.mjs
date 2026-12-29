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
  const bytes = Buffer.from('RIFF\x04\0\0\0WEBP')
  const hash = createHash('sha256').update(bytes).digest('hex')
  const row = { ...example, gallery: [{ thumb: hash, src: hash }] }
  validateShowcases([row], new Set(['test']), () => bytes)
  assert.throws(() => validateShowcases([row], new Set(['test']), () => Buffer.alloc(15)), /WebP/)
})
