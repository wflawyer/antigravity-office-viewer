# Contributing to Antigravity Office Viewer

Thank you for your interest in contributing!

## Development Setup

1. Fork and clone the repository.
2. Install dependencies (Node.js >= 18 required):
   ```bash
   npm install
   ```
3. Make changes in `server/` or `ui/`.
4. Rebuild the single-file UI bundle and run all tests:
   ```bash
   npm run check
   ```
5. Ensure `dist/office-viewer.html` is up to date if you modified files under `ui/`, because the plugin ships pre-built for zero-install usage.

## Guidelines

- Keep `server/` strictly dependency-free (Node.js built-in modules only).
- Ensure no external HTTP `<script>` or `<link>` tags are introduced into `dist/office-viewer.html`.
- Add or update unit tests in `test/` for any parser or server changes.
