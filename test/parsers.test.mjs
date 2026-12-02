import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import * as pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs'
import { parsePptxBuffer } from '../ui/parsers/pptx-parser.js'
import { parseDelimitedText, parseXlsxBuffer } from '../ui/parsers/xlsx-parser.js'
import { findAll, getText, parseXml } from '../ui/parsers/xml-lite.js'
import { createSamplePdfBuffer, createSamplePptxBuffer, createSampleXlsxBuffer } from './fixtures.mjs'

if (typeof globalThis.pdfjsWorker === 'undefined') {
  globalThis.pdfjsWorker = pdfjsWorker
}

const ROOT = fileURLToPath(new URL('..', import.meta.url))

test('xml-lite parses namespaces, self-closing tags, CDATA, and entities', () => {
  const xml = `<?xml version="1.0"?><w:root xmlns:w="urn:test"><w:item id="1" flag="a&amp;b"/><w:txt><![CDATA[x<y]]></w:txt><w:ent>A &lt; B &#x4E2D;</w:ent></w:root>`
  const doc = parseXml(xml)
  const items = findAll(doc, 'item')
  assert.equal(items.length, 1)
  assert.equal(items[0].attrs.id, '1')
  assert.equal(items[0].attrs.flag, 'a&b')
  assert.equal(getText(findAll(doc, 'txt')[0]), 'x<y')
  assert.equal(getText(findAll(doc, 'ent')[0]), 'A < B 中')
})

test('parseDelimitedText handles UTF-8 BOM, quoted commas, escaped quotes, and multiline cells', () => {
  const csv = '\uFEFFName,Amount,Note\r\n"Alice, A.",100,"Line 1\nLine ""2"""\r\nBob,200,OK\r\n'
  const res = parseDelimitedText(csv, '.csv', 'Data')
  assert.equal(res.sheets.length, 1)
  const sheet = res.sheets[0]
  assert.equal(sheet.name, 'Data')
  assert.equal(sheet.rowCount, 3)
  assert.equal(sheet.colCount, 3)
  assert.deepEqual(sheet.rows[1], ['Alice, A.', '100', 'Line 1\nLine "2"'])
  assert.deepEqual(sheet.rows[2], ['Bob', '200', 'OK'])
})

test('parseXlsxBuffer parses multi-sheet workbook, shared strings, dates, and merges', async () => {
  const buf = await createSampleXlsxBuffer()
  const res = await parseXlsxBuffer(buf)
  assert.equal(res.sheets.length, 2)

  const s1 = res.sheets[0]
  assert.equal(s1.name, 'Summary')
  assert.deepEqual(s1.rows[0], ['项目名称', '金额', '日期'])
  assert.equal(s1.rows[1][0], '案件审查')
  assert.equal(s1.rows[1][1], '12800')
  assert.match(s1.rows[1][2], /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(s1.merges.length, 1)
  assert.deepEqual(s1.merges[0], { sRow: 2, sCol: 0, eRow: 2, eCol: 1 })

  const s2 = res.sheets[1]
  assert.equal(s2.name, '明细表')
  assert.equal(s2.rows[0][0], 'Inline Header')
  assert.equal(s2.rows[1][0], 'TRUE')
})

test('parsePptxBuffer parses aspect ratio, slides, titles, tables, and speaker notes', async () => {
  const buf = await createSamplePptxBuffer()
  const deck = await parsePptxBuffer(buf)
  assert.equal(deck.slides.length, 2)
  assert.ok(Math.abs(deck.aspectRatio - 16 / 9) < 0.01)

  const slide1 = deck.slides[0]
  assert.equal(slide1.title, '季度总结汇报')
  assert.equal(slide1.background, '#F8FAFC')
  assert.ok(slide1.notes.includes('核心业绩增长'))

  const slide2 = deck.slides[1]
  assert.equal(slide2.title, '关键指标')
  const tbl = slide2.elements.find((e) => e.kind === 'table')
  assert.ok(tbl)
  assert.deepEqual(tbl.rows[1], ['完成率', '98%'])
})

test('pdfjs-dist inline worker parses PDF offline with isEvalSupported=false', async () => {
  const pdfBuf = createSamplePdfBuffer('Hello Antigravity PDF Viewer')
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuf),
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0,
  })
  const doc = await loadingTask.promise
  assert.equal(doc.numPages, 1)
  const page = await doc.getPage(1)
  const content = await page.getTextContent()
  const extracted = content.items.map((it) => it.str).join(' ')
  assert.ok(extracted.includes('Hello Antigravity PDF Viewer'))
  await loadingTask.destroy()
})

test('dist/office-viewer.html exists, is offline-clean, under 10 MiB, and valid JS', () => {
  const distPath = join(ROOT, 'dist', 'office-viewer.html')
  assert.ok(existsSync(distPath), 'dist/office-viewer.html must exist')
  const size = statSync(distPath).size
  assert.ok(size > 50_000 && size < 10 * 1024 * 1024, `Unexpected bundle size: ${size}`)
  const html = readFileSync(distPath, 'utf8')
  assert.equal(/<script[^>]+src\s*=\s*["']https?:/i.test(html), false)
  assert.equal(/<link[^>]+href\s*=\s*["']https?:/i.test(html), false)
  const sStart = html.lastIndexOf('<script>')
  const sEnd = html.lastIndexOf('</script>')
  assert.ok(sStart >= 0 && sEnd > sStart, 'Inline script must exist')
  new Function(html.slice(sStart + 8, sEnd))
})
