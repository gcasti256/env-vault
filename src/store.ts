export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface Variable {
  id: string;
  projectId: string;
  key: string;
  value: string;
  isSecret: boolean;
  notes: string;
  createdAt: string;
}

const PROJECTS_KEY = "envvault_projects";
const VARIABLES_KEY = "envvault_variables";

function generateId(): string {
  return crypto.randomUUID();
}

function load<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function save<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

// Seed data on first run
export function initStore() {
  if (localStorage.getItem(PROJECTS_KEY)) return;

  const projects: Project[] = [
    { id: generateId(), name: "ai-chat-platform", description: "Real-time AI chat application", color: "#6366f1", createdAt: new Date().toISOString() },
    { id: generateId(), name: "api-hub", description: "API aggregator service", color: "#22c55e", createdAt: new Date().toISOString() },
    { id: generateId(), name: "realtime-dash", description: "Real-time monitoring dashboard", color: "#f59e0b", createdAt: new Date().toISOString() },
  ];

  const variables: Variable[] = [
    { id: generateId(), projectId: projects[0].id, key: "NEXT_PUBLIC_APP_URL", value: "http://localhost:3000", isSecret: false, notes: "Local dev URL", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[0].id, key: "ANTHROPIC_API_KEY", value: "sk-ant-xxxxxxxxxxxx", isSecret: true, notes: "Claude API key", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[0].id, key: "OPENAI_API_KEY", value: "sk-xxxxxxxxxxxx", isSecret: true, notes: "GPT-4 fallback", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[0].id, key: "DATABASE_URL", value: "file:./chat.db", isSecret: false, notes: "SQLite path", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[1].id, key: "PORT", value: "4000", isSecret: false, notes: "Server port", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[1].id, key: "REDIS_URL", value: "redis://localhost:6379", isSecret: false, notes: "Cache layer", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[1].id, key: "API_SECRET", value: "super-secret-key-123", isSecret: true, notes: "Internal auth token", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[2].id, key: "VITE_WS_URL", value: "ws://localhost:8080", isSecret: false, notes: "WebSocket endpoint", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[2].id, key: "GITHUB_TOKEN", value: "ghp_xxxxxxxxxxxx", isSecret: true, notes: "GitHub API access", createdAt: new Date().toISOString() },
    { id: generateId(), projectId: projects[2].id, key: "WEATHER_API_KEY", value: "abc123def456", isSecret: true, notes: "OpenWeather API", createdAt: new Date().toISOString() },
  ];

  save(PROJECTS_KEY, projects);
  save(VARIABLES_KEY, variables);
}

// Project CRUD
export function getProjects(): Project[] {
  return load<Project>(PROJECTS_KEY).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createProject(name: string, description: string, color: string): Project {
  const projects = load<Project>(PROJECTS_KEY);
  const project: Project = { id: generateId(), name, description, color, createdAt: new Date().toISOString() };
  projects.push(project);
  save(PROJECTS_KEY, projects);
  return project;
}

export function deleteProject(id: string) {
  const projects = load<Project>(PROJECTS_KEY).filter((p) => p.id !== id);
  save(PROJECTS_KEY, projects);
  // Cascade delete variables
  const variables = load<Variable>(VARIABLES_KEY).filter((v) => v.projectId !== id);
  save(VARIABLES_KEY, variables);
}

// Variable CRUD
export function getVariables(projectId: string, search?: string): Variable[] {
  let vars = load<Variable>(VARIABLES_KEY).filter((v) => v.projectId === projectId);
  if (search) {
    const term = search.toLowerCase();
    vars = vars.filter((v) => v.key.toLowerCase().includes(term) || v.value.toLowerCase().includes(term) || v.notes.toLowerCase().includes(term));
  }
  return vars.sort((a, b) => a.key.localeCompare(b.key));
}

export function getVariableCount(projectId: string): number {
  return load<Variable>(VARIABLES_KEY).filter((v) => v.projectId === projectId).length;
}

export function createVariable(projectId: string, key: string, value: string, isSecret: boolean, notes: string): Variable {
  const variables = load<Variable>(VARIABLES_KEY);
  const existing = variables.find((v) => v.projectId === projectId && v.key === key);
  if (existing) throw new Error("Variable key already exists in this project");
  const variable: Variable = { id: generateId(), projectId, key, value, isSecret, notes, createdAt: new Date().toISOString() };
  variables.push(variable);
  save(VARIABLES_KEY, variables);
  return variable;
}

export function updateVariable(id: string, updates: Partial<Pick<Variable, "key" | "value" | "isSecret" | "notes">>) {
  const variables = load<Variable>(VARIABLES_KEY);
  const idx = variables.findIndex((v) => v.id === id);
  if (idx === -1) return;
  variables[idx] = { ...variables[idx], ...updates };
  save(VARIABLES_KEY, variables);
}

export function deleteVariable(id: string) {
  const variables = load<Variable>(VARIABLES_KEY).filter((v) => v.id !== id);
  save(VARIABLES_KEY, variables);
}

// Import/Export
export function parseEnvFile(content: string): Array<{ key: string; value: string }> {
  const lines = content.split("\n");
  const vars: Array<{ key: string; value: string }> = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key) vars.push({ key, value });
  }
  return vars;
}

export function importEnvFile(projectId: string, content: string): { imported: number; skipped: number } {
  const parsed = parseEnvFile(content);
  let imported = 0;
  let skipped = 0;
  for (const { key, value } of parsed) {
    const isSecret = /key|secret|token|password/i.test(key);
    try {
      createVariable(projectId, key, value, isSecret, "");
      imported++;
    } catch {
      // Key already exists — update instead
      const variables = load<Variable>(VARIABLES_KEY);
      const existing = variables.find((v) => v.projectId === projectId && v.key === key);
      if (existing) {
        existing.value = value;
        save(VARIABLES_KEY, variables);
        imported++;
      } else {
        skipped++;
      }
    }
  }
  return { imported, skipped };
}

export function exportEnvFile(projectId: string): string {
  const vars = getVariables(projectId);
  return vars.map((v) => {
    const prefix = v.notes ? `# ${v.notes}\n` : "";
    const needsQuotes = v.value.includes(" ") || v.value.includes("#") || v.value.includes("=");
    return `${prefix}${v.key}=${needsQuotes ? `"${v.value}"` : v.value}`;
  }).join("\n") + "\n";
}
