---
name: office-viewer
description: Offline Office document viewer MCP App in the Antigravity side pane for Word (.docx/.doc), Excel (.xlsx/.xls/.csv/.tsv), and PowerPoint (.pptx/.ppt). Use when the user wants to preview, inspect, or browse Office documents, or right after generating/updating an Office file.
---

# Office 预览器（Office Viewer）

通过 `preview_office` 工具在 Antigravity 右侧边栏或独立视图中纯本地离线渲染常见 Office 文档：
- **Word**：`.docx`（原生排版还原）、`.doc`（自动通过系统转换器只读转码预览）
- **Excel / 表格**：`.xlsx`、`.csv`、`.tsv`、`.xls`（多工作表切换、列排序、筛选、合并单元格、导出 CSV）
- **PowerPoint**：`.pptx`、`.ppt`（幻灯片画布渲染、单页演示/连续滚动、演讲者备注）

## 调用方法

1. **直接预览指定文件**：调用 `preview_office({ path: "<绝对路径或 file:// URI>" })`。
2. **浏览目录或最近文档**：调用 `preview_office({ dir: "<可选目录>" })` 或空参 `{}` 打开文件浏览面板。
