import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  createSampleDocxBuffer,
  createSamplePdfBuffer,
  createSamplePptxBuffer,
  createSampleXlsxBuffer,
} from './fixtures.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SERVER_PATH = join(ROOT, 'server', 'mcp-server.mjs')

function createRpcClient(dataDir) {
  const child = spawn(process.execPath, [SERVER_PATH, `--data_dir=${dataDir}`], {
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  let buf = ''
  const pending = new Map()
  let nextId = 1

  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8')
    let idx
    while ((idx = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, idx).trim()
      buf = buf.slice(idx + 1)
      if (!line) continue
      const msg = JSON.parse(line)
      if (pending.has(msg.id)) {
        pending.get(msg.id)(msg)
        pending.delete(msg.id)
      }
    }
  })

  const rpc = (method, params = {}) => {
    const id = nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${method}`)), 8000)
      pending.set(id, (msg) => {
        clearTimeout(timer)
        if (msg.error) reject(new Error(`RPC ${msg.error.code}: ${msg.error.message}`))
        else resolve(msg.result)
      })
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
    })
  }

  const close = () => {
    child.kill()
  }

  return { rpc, close }
}

test('MCP server full protocol, streaming, directory browsing, and security guards', async () => {
  const workDir = mkdtempSync(join(tmpdir(), 'office-viewer-test-'))
  const dataDir = join(workDir, 'data')
  const subDir = join(workDir, 'nested')
  mkdirSync(subDir, { recursive: true })

  const docxPath = join(workDir, 'brief.docx')
  const xlsxPath = join(workDir, 'ledger.xlsx')
  const csvPath = join(subDir, 'table.csv')
  const pptxPath = join(subDir, 'deck.pptx')
  const pdfPath = join(subDir, 'evidence.pdf')
  const lockPath = join(workDir, '~$brief.docx')
  const envPath = join(workDir, '.env')
  const txtPath = join(workDir, 'notes.txt')

  writeFileSync(docxPath, await createSampleDocxBuffer())
  writeFileSync(xlsxPath, await createSampleXlsxBuffer())
  writeFileSync(csvPath, 'colA,colB\n1,2\n', 'utf8')
  writeFileSync(pptxPath, await createSamplePptxBuffer())
  writeFileSync(pdfPath, createSamplePdfBuffer('Hello Antigravity PDF Viewer'))
  writeFileSync(lockPath, 'lock')
  writeFileSync(envPath, 'SECRET=1')
  writeFileSync(txtPath, 'plain text')

  const client = createRpcClient(dataDir)
  try {
    // 1. initialize
    const init = await client.rpc('initialize', { protocolVersion: '2025-06-18' })
    assert.equal(init.serverInfo.name, 'office-viewer')
    assert.ok(init.capabilities.tools && init.capabilities.resources)

    // 2. tools/list
    const toolsList = await client.rpc('tools/list')
    const names = toolsList.tools.map((t) => t.name)
    assert.deepEqual(names, [
      'preview_office',
      'office_app_open_file',
      'office_app_list_dir',
      'office_app_get_state',
      'office_app_system_action',
    ])
    const mainTool = toolsList.tools[0]
    assert.equal(mainTool._meta.ui.resourceUri, 'ui://office-viewer/app.html')
    assert.equal(mainTool._meta['com.google.antigravity/ui'].entrypoints.length, 2)

    // 3. resources/list & resources/read
    const resList = await client.rpc('resources/list')
    assert.equal(resList.resources[0].mimeType, 'text/html;profile=mcp-app')
    const resRead = await client.rpc('resources/read', { uri: 'ui://office-viewer/app.html' })
    assert.ok(resRead.contents[0].text.includes('Office Viewer'))
    assert.ok(resRead.contents[0]._meta.ui.csp.connectDomains[0].startsWith('http://127.0.0.1:'))

    // 4. preview_office (file + browse)
    const pFile = await client.rpc('tools/call', { name: 'preview_office', arguments: { path: docxPath } })
    assert.equal(pFile.structuredContent.mode, 'file')
    assert.equal(pFile.structuredContent.file.category, 'word')

    const pBrowse = await client.rpc('tools/call', { name: 'preview_office', arguments: { dir: workDir } })
    assert.equal(pBrowse.structuredContent.mode, 'browse')

    // 5. office_app_open_file across formats & file:// URI + HTTP stream verification
    for (const [targetPath, expectedCat, magicKind] of [
      [pathToFileURL(docxPath).href, 'word', 'zip'],
      [xlsxPath, 'spreadsheet', 'zip'],
      [csvPath, 'spreadsheet', 'csv'],
      [pptxPath, 'presentation', 'zip'],
      [pdfPath, 'pdf', 'pdf'],
    ]) {
      const opened = await client.rpc('tools/call', {
        name: 'office_app_open_file',
        arguments: { path: targetPath },
      })
      assert.equal(opened.structuredContent.ok, true)
      assert.equal(opened.structuredContent.file.category, expectedCat)
      const fetchUrl = opened.structuredContent.file.fetchUrl
      const resp = await fetch(fetchUrl)
      assert.equal(resp.status, 200)
      const buf = Buffer.from(await resp.arrayBuffer())
      if (magicKind === 'zip') {
        assert.equal(buf.subarray(0, 4).toString('hex'), '504b0304')
      } else if (magicKind === 'pdf') {
        assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-')
      } else {
        assert.ok(buf.toString('utf8').includes('colA,colB'))
      }

      // Invalid token / path must return 404
      const badUrl = fetchUrl.replace(/\/file\/[0-9a-f]+/, '/file/0000000000000000')
      const badResp = await fetch(badUrl)
      assert.equal(badResp.status, 404)
    }

    // 6. Security rejections
    for (const badPath of [lockPath, envPath, txtPath, '/etc/hosts']) {
      const res = await client.rpc('tools/call', {
        name: 'office_app_open_file',
        arguments: { path: badPath },
      })
      assert.equal(res.isError, true, `Should reject ${badPath}`)
    }

    // 7. office_app_list_dir (category filter + recursive search) & office_app_get_state
    const listAll = await client.rpc('tools/call', {
      name: 'office_app_list_dir',
      arguments: { dir: workDir, recursive: true, category: 'all' },
    })
    assert.equal(listAll.structuredContent.files.length, 5)

    const listPpt = await client.rpc('tools/call', {
      name: 'office_app_list_dir',
      arguments: { dir: workDir, recursive: true, category: 'presentation' },
    })
    assert.equal(listPpt.structuredContent.files.length, 1)
    assert.equal(listPpt.structuredContent.files[0].name, 'deck.pptx')

    const listPdf = await client.rpc('tools/call', {
      name: 'office_app_list_dir',
      arguments: { dir: workDir, recursive: true, category: 'pdf' },
    })
    assert.equal(listPdf.structuredContent.files.length, 1)
    assert.equal(listPdf.structuredContent.files[0].name, 'evidence.pdf')

    const state = await client.rpc('tools/call', { name: 'office_app_get_state', arguments: {} })
    assert.equal(state.structuredContent.recent.length, 5)
  } finally {
    client.close()
    rmSync(workDir, { recursive: true, force: true })
  }
})
