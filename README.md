# Workflow Wiki - Browser Extension

A Scribe-like browser extension that captures browser workflows and generates documentation automatically.

## Features

- **Workflow Recording**: Capture clicks, inputs, form submissions, and selections
- **Smart Selectors**: Generates robust CSS selectors and XPath for each element
- **Screenshot Capture**: Automatically captures screenshots for each step
- **Wiki Generation**: Export workflows as HTML or Markdown documentation
- **Side Panel UI**: Modern, easy-to-use interface
- **Local Storage**: All data stored locally using IndexedDB

## Installation

### Development Setup

1. **Install dependencies:**
   ```bash
   cd workflow-wiki-extension
   npm install
   ```

2. **Build the extension:**
   ```bash
   npm run build
   ```

3. **Load in Chrome:**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `workflow-wiki-extension` folder

### Development Mode

For live reloading during development:
```bash
npm run dev
```

## Usage

1. **Start Recording:**
   - Click the extension icon in Chrome toolbar
   - Click "Start Recording" button
   - Navigate and interact with web pages normally

2. **Stop Recording:**
   - Click the extension icon again
   - Click "Stop Recording"
   - The recording will be saved automatically

3. **View & Export:**
   - Open the Side Panel (click "Open Side Panel" in popup)
   - Browse saved workflows
   - Click on a workflow to preview
   - Export as HTML or Markdown

## Project Structure

```
workflow-wiki-extension/
├── manifest.json           # Extension configuration
├── package.json           # Dependencies
├── vite.config.ts        # Build configuration
├── src/
│   ├── background/       # Service worker
│   ├── content/          # Content scripts (DOM capture)
│   ├── sidepanel/        # React UI components
│   ├── popup/            # Quick action popup
│   ├── storage/          # IndexedDB operations
│   ├── wiki-generator/   # Export functionality
│   └── utils/            # TypeScript types
└── public/
    └── icons/            # Extension icons
```

## Tech Stack

- **Chrome Manifest V3**
- **TypeScript**
- **React 18**
- **Vite** (build tool)
- **IndexedDB** (storage)

## Captured Events

- Click events
- Input/text entry
- Form submissions
- Select/dropdown changes
- Page navigation

## Export Formats

### HTML Export
- Beautiful, styled documentation
- Self-contained single file
- Includes screenshots
- Print-friendly

### Markdown Export
- Compatible with wikis (GitHub, Notion, etc.)
- Includes image references
- Easy to edit

## License

MIT
