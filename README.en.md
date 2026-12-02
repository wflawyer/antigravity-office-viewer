# Antigravity Office Viewer

English | [简体中文](./README.md)

A local-first, offline, zero-runtime-dependency **Antigravity MCP App plugin** that brings full Office & PDF document preview directly into the Antigravity side pane.

Preview **Word (`.docx` / `.doc`)**, **Excel & Spreadsheets (`.xlsx` / `.xls` / `.csv` / `.tsv`)**, **PowerPoint (`.pptx` / `.ppt`)**, and **PDF (`.pdf`)** offline with zero cloud uploads and strictly read-only access to your files.

---

## Key Features

- **All-in-One Office & PDF Rendering**
  - **Word (`.docx` / `.doc`)**: Rich layout fidelity (headings, tables, headers/footers, embedded images), collapsible document outline, word/page stats, and cross-platform CJK font fallbacks.
  - **Excel & Spreadsheets (`.xlsx` / `.xls` / `.csv` / `.tsv`)**: Multi-sheet tabs, merged cells (`rowspan`/`colspan`), column sorting, live row filtering, numeric alignment, copy table, and one-click CSV export.
  - **PowerPoint (`.pptx` / `.ppt`)**: Toggle between **Slide Deck mode** (`←` / `→` keyboard navigation) and **Continuous Scroll mode**, rendering shapes, colors, embedded images, tables, and collapsible **Speaker Notes**.
  - **PDF (`.pdf`)**: Inline offline PDF.js rendering (no external workers), **Continuous / Single-Page** modes, lazy viewport rendering, **bookmark outline**, **90° rotation**, in-document search, and **text selection + Cite-to-Chat**.
- **Cross-Platform (macOS / Windows / Linux)**
  - Native external open (`open` / `start` / `xdg-open`), reveal in file manager, and OS file picker dialog.
  - Legacy binary formats (`.doc` / `.xls` / `.ppt`) are converted read-only into an OS temp cache via macOS `textutil` or LibreOffice (`soffice`).
- **Productivity & Workflow Integration**
  - Reading themes: **Paper / Warm / Dark**
  - In-document search with highlights & jump navigation (`⌘F` / `Ctrl+F`)
  - Print / Save as PDF (`@media print` layout)
  - **Cite to Chat**: Attach the active file path or highlighted excerpt directly to your next Antigravity prompt
  - **Bilingual UI (English / 简体中文)**: Automatically follows host locale with a manual toggle
  - **Zero Runtime Dependencies**: Ships with a pre-built single-file UI bundle (`dist/office-viewer.html`) so users can install and run without `npm install`.

---

## Supported Formats

| Category | Native Offline Rendering | Read-Only Temp Conversion |
| :--- | :--- | :--- |
| **Word** | `.docx` | `.doc` (macOS `textutil` or LibreOffice) |
| **Spreadsheet** | `.xlsx`, `.csv`, `.tsv` | `.xls` (LibreOffice) |
| **Presentation** | `.pptx` | `.ppt` (LibreOffice) |
| **PDF** | `.pdf` | — |

---

## Installation

```bash
git clone https://github.com/wflawyer/antigravity-office-viewer.git
cd antigravity-office-viewer
node scripts/install-local.mjs
```

On Windows (or to copy instead of symlink):

```bash
node scripts/install-local.mjs --copy
```

Antigravity discovers the plugin automatically under `~/.gemini/config/plugins/office-viewer/` with no restart required.

---

## Usage

1. **Open from Side Pane**: Click **`+`** in the Antigravity side pane and choose **Office 预览** (or drag & drop `.docx` / `.xlsx` / `.csv` / `.tsv` / `.pptx` / `.pdf` directly into the panel).
2. **Ask the Agent**: Say *"Preview this Word/Excel/PPT/PDF file in the side pane"* — the agent calls `preview_office` automatically.

---

## Privacy & Security

- **100% Offline Bundle**: Zero external CDN scripts or stylesheets.
- **Read-Only Source Files**: Legacy format conversions only write to OS temp directories.
- **Scoped Local Stream**: The ephemeral HTTP server binds strictly to `127.0.0.1` with a random 24-hex token prefix and blocks sensitive files (`.env`, `.ssh`, private keys) and `~$` Office lock files.

---

## Development & Testing

```bash
npm install
npm run build   # Bundle single-file UI to dist/office-viewer.html
npm test        # Run parser + MCP server test suite (node:test)
npm run check   # Build and run all tests
```

---

## License

[MIT License](./LICENSE)
