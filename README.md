# EnvVault

Secure environment variable manager for development workflows. Organize, store, and export `.env` files across all your projects from a single dashboard.

## Features

- **Project-based organization** — Group variables by project with color-coded labels
- **Secret masking** — Sensitive values hidden by default with reveal toggle
- **Import/Export** — Paste `.env` contents to import, download `.env` files to export
- **Smart detection** — Auto-flags keys containing "KEY", "SECRET", "TOKEN", or "PASSWORD" as secrets
- **Search** — Filter variables across projects by key, value, or notes
- **Copy to clipboard** — One-click copy any variable value
- **Inline editing** — Edit keys, values, and notes directly in the table
- **Persistent storage** — Data saved to localStorage, survives page refreshes
- **Auto-seeded** — Starts with sample projects and variables for demo purposes

## Tech Stack

- **React 19** — Hooks-based UI with TypeScript
- **Vite** — Fast build and dev server
- **Tailwind CSS v4** — Dark theme with CSS custom properties
- **localStorage** — Zero-config client-side persistence

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The app seeds itself with sample data on first load.

## Architecture

```
src/
├── App.tsx       # Main vault UI — sidebar, table, forms, modals
├── store.ts      # Data layer — CRUD, import/export, localStorage persistence
├── main.tsx      # React entry point
└── index.css     # Theme variables + Tailwind
```

## API (store.ts)

| Function | Description |
|----------|-------------|
| `getProjects()` | List all projects sorted by creation date |
| `createProject(name, desc, color)` | Create a new project |
| `deleteProject(id)` | Delete project and cascade-delete variables |
| `getVariables(projectId, search?)` | List/search variables for a project |
| `createVariable(projectId, key, value, isSecret, notes)` | Add a variable |
| `updateVariable(id, updates)` | Update variable fields |
| `deleteVariable(id)` | Remove a variable |
| `importEnvFile(projectId, content)` | Parse and import `.env` file contents |
| `exportEnvFile(projectId)` | Generate `.env` file string |

## License

MIT
