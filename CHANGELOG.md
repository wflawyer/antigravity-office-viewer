# Changelog

All notable changes to `antigravity-office-viewer` are documented in this file.

## [1.1.0] - 2026-12-02

### Added
- **Offline PDF Reader (`.pdf`)** powered by inline `pdfjs-dist` (zero external network/worker requests, `isEvalSupported: false`).
- PDF capabilities: continuous scroll & single-page modes (`←`/`→`), lazy viewport rendering, bookmark outline parsing, 90° page rotation, zoom-to-width, selectable text layer, in-document search (`⌘F`/`Ctrl+F`), copy text, print, and Cite-to-Chat.
- PDF category filter in directory browser, drag & drop `.pdf` support, and cross-platform native file picker filter updates.

## [1.0.0] - 2026-12-02

### Added
- Full offline side-pane rendering for Word (`.docx` / `.doc`), Excel & delimited tables (`.xlsx` / `.xls` / `.csv` / `.tsv`), and PowerPoint (`.pptx` / `.ppt`).
- Zero-dependency Node.js MCP server (`server/mcp-server.mjs`) with ephemeral authenticated local file streaming and read-only legacy format conversion (`textutil` / LibreOffice).
- Cross-platform OS integration (`server/platform.mjs`) for macOS, Windows, and Linux.
- Pure JS OOXML parsers (`ui/parsers/xml-lite.js`, `xlsx-parser.js`, `pptx-parser.js`) and modular renderers (`ui/renderers/`).
- Bilingual UI (简体中文 / English), Paper/Warm/Dark reading themes, collapsible outline, in-document search (`⌘F` / `Ctrl+F`), document stats popover, print/PDF styling, and Cite-to-Chat integration.
- Automated `node:test` test suite and GitHub Actions CI matrix (`ubuntu-latest` / `macos-latest`, Node 20 / 22).
