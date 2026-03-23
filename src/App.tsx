import { useState, useEffect, useMemo } from "react";
import {
  type Project,
  type Variable,
  initStore,
  getProjects,
  createProject,
  deleteProject,
  getVariables,
  getVariableCount,
  createVariable,
  updateVariable,
  deleteVariable,
  importEnvFile,
  exportEnvFile,
} from "./store";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [variables, setVariables] = useState<Variable[]>([]);
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [showNewProject, setShowNewProject] = useState(false);
  const [showNewVar, setShowNewVar] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newProj, setNewProj] = useState({ name: "", description: "", color: "#6366f1" });
  const [newVar, setNewVar] = useState({ key: "", value: "", isSecret: false, notes: "" });
  const [editVals, setEditVals] = useState({ key: "", value: "", isSecret: false, notes: "" });
  const [importText, setImportText] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  const notify = (msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const refresh = () => {
    setProjects(getProjects());
    if (selectedId) setVariables(getVariables(selectedId, search || undefined));
  };

  useEffect(() => { initStore(); refresh(); }, []);
  useEffect(() => { if (selectedId) setVariables(getVariables(selectedId, search || undefined)); }, [selectedId, search]);

  const varCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of projects) map[p.id] = getVariableCount(p.id);
    return map;
  }, [projects, variables]);

  const currentProject = projects.find((p) => p.id === selectedId);

  const handleCreateProject = () => {
    if (!newProj.name.trim()) return;
    try {
      createProject(newProj.name.trim(), newProj.description, newProj.color);
      setNewProj({ name: "", description: "", color: "#6366f1" });
      setShowNewProject(false);
      notify("Project created");
      refresh();
    } catch (e) {
      notify((e as Error).message, "err");
    }
  };

  const handleDeleteProject = (id: string) => {
    if (!confirm("Delete this project and all its variables?")) return;
    deleteProject(id);
    if (selectedId === id) { setSelectedId(null); setVariables([]); }
    notify("Project deleted");
    refresh();
  };

  const handleCreateVar = () => {
    if (!newVar.key.trim() || !selectedId) return;
    try {
      createVariable(selectedId, newVar.key.trim(), newVar.value, newVar.isSecret, newVar.notes);
      setNewVar({ key: "", value: "", isSecret: false, notes: "" });
      setShowNewVar(false);
      notify("Variable added");
      refresh();
    } catch (e) {
      notify((e as Error).message, "err");
    }
  };

  const handleUpdateVar = (id: string) => {
    updateVariable(id, editVals);
    setEditingId(null);
    notify("Variable updated");
    refresh();
  };

  const handleDeleteVar = (id: string) => {
    deleteVariable(id);
    notify("Variable deleted");
    refresh();
  };

  const handleExport = () => {
    if (!selectedId || !currentProject) return;
    const content = exportEnvFile(selectedId);
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentProject.name}.env`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported .env file");
  };

  const handleImport = () => {
    if (!selectedId || !importText.trim()) return;
    const result = importEnvFile(selectedId, importText);
    setImportText("");
    setShowImport(false);
    notify(`Imported ${result.imported} variables`);
    refresh();
  };

  const toggleReveal = (id: string) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const copyValue = (value: string) => {
    navigator.clipboard.writeText(value);
    notify("Copied to clipboard");
  };

  const startEdit = (v: Variable) => {
    setEditingId(v.id);
    setEditVals({ key: v.key, value: v.value, isSecret: v.isSecret, notes: v.notes });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg-base)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3.5" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: "var(--accent)" }}>EV</div>
          <h1 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>EnvVault</h1>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>
            {projects.length} projects
          </span>
        </div>
        <input
          type="text"
          placeholder="Search variables..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-1.5 rounded-md text-sm w-64"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
        />
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 flex flex-col flex-shrink-0" style={{ borderRight: "1px solid var(--border)", background: "var(--bg-surface)" }}>
          <div className="p-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Projects</span>
            <button
              onClick={() => setShowNewProject(!showNewProject)}
              className="w-6 h-6 rounded flex items-center justify-center text-sm cursor-pointer"
              style={{ background: "var(--accent)", color: "white" }}
            >+</button>
          </div>

          {showNewProject && (
            <div className="p-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <input type="text" placeholder="Project name" value={newProj.name}
                onChange={(e) => setNewProj({ ...newProj, name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && handleCreateProject()}
                className="w-full px-2 py-1.5 rounded text-sm mb-2"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                autoFocus />
              <input type="text" placeholder="Description" value={newProj.description}
                onChange={(e) => setNewProj({ ...newProj, description: e.target.value })}
                className="w-full px-2 py-1.5 rounded text-sm mb-2"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }} />
              <div className="flex items-center gap-2">
                <input type="color" value={newProj.color}
                  onChange={(e) => setNewProj({ ...newProj, color: e.target.value })}
                  className="w-8 h-8 rounded cursor-pointer border-0" />
                <button onClick={handleCreateProject} className="flex-1 py-1.5 rounded text-sm font-medium text-white cursor-pointer"
                  style={{ background: "var(--accent)" }}>Create</button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {projects.map((p) => (
              <button key={p.id} onClick={() => setSelectedId(p.id)}
                className="w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer"
                style={{ borderBottom: "1px solid var(--border)", background: selectedId === p.id ? "var(--bg-elevated)" : "transparent" }}>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>{p.name}</div>
                  <div className="text-xs" style={{ color: "var(--text-muted)" }}>{varCounts[p.id] || 0} vars</div>
                </div>
                <span onClick={(e) => { e.stopPropagation(); handleDeleteProject(p.id); }}
                  className="opacity-0 hover:opacity-100 text-xs px-1 cursor-pointer transition-opacity"
                  style={{ color: "var(--danger)" }}>x</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {selectedId && currentProject ? (
            <>
              <div className="px-6 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ background: currentProject.color }} />
                  <div>
                    <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>{currentProject.name}</h2>
                    {currentProject.description && <p className="text-xs" style={{ color: "var(--text-muted)" }}>{currentProject.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowImport(!showImport)} className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer"
                    style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>Import .env</button>
                  <button onClick={handleExport} className="px-3 py-1.5 rounded text-xs font-medium cursor-pointer"
                    style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>Export .env</button>
                  <button onClick={() => setShowNewVar(!showNewVar)} className="px-3 py-1.5 rounded text-xs font-medium text-white cursor-pointer"
                    style={{ background: "var(--accent)" }}>+ Add Variable</button>
                </div>
              </div>

              {showImport && (
                <div className="px-6 py-4" style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-surface)" }}>
                  <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>Paste .env file contents:</p>
                  <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={5}
                    className="w-full px-3 py-2 rounded text-sm font-mono mb-2"
                    style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)", resize: "vertical" }}
                    placeholder={"API_KEY=your-key-here\nDATABASE_URL=postgres://..."} />
                  <div className="flex gap-2">
                    <button onClick={handleImport} className="px-3 py-1.5 rounded text-xs font-medium text-white cursor-pointer"
                      style={{ background: "var(--accent)" }}>Import</button>
                    <button onClick={() => { setShowImport(false); setImportText(""); }} className="px-3 py-1.5 rounded text-xs cursor-pointer"
                      style={{ color: "var(--text-muted)" }}>Cancel</button>
                  </div>
                </div>
              )}

              {showNewVar && (
                <div className="px-6 py-4" style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-surface)" }}>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <input type="text" placeholder="KEY_NAME" value={newVar.key}
                      onChange={(e) => setNewVar({ ...newVar, key: e.target.value.toUpperCase() })}
                      className="px-3 py-2 rounded text-sm font-mono"
                      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }} autoFocus />
                    <input type="text" placeholder="value" value={newVar.value}
                      onChange={(e) => setNewVar({ ...newVar, value: e.target.value })}
                      className="px-3 py-2 rounded text-sm font-mono"
                      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }} />
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="text" placeholder="Notes (optional)" value={newVar.notes}
                      onChange={(e) => setNewVar({ ...newVar, notes: e.target.value })}
                      className="flex-1 px-3 py-2 rounded text-sm"
                      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }} />
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: "var(--text-secondary)" }}>
                      <input type="checkbox" checked={newVar.isSecret}
                        onChange={(e) => setNewVar({ ...newVar, isSecret: e.target.checked })} /> Secret
                    </label>
                    <button onClick={handleCreateVar} className="px-4 py-2 rounded text-sm font-medium text-white cursor-pointer"
                      style={{ background: "var(--accent)" }}>Add</button>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ background: "var(--bg-surface)" }}>
                      {["Key", "Value", "Notes", "Actions"].map((h) => (
                        <th key={h} className={`px-6 py-2.5 text-xs font-medium uppercase tracking-wider ${h === "Actions" ? "text-right" : "text-left"}`}
                          style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {variables.map((v) => (
                      <tr key={v.id} className="group" style={{ borderBottom: "1px solid var(--border)" }}>
                        {editingId === v.id ? (
                          <>
                            <td className="px-6 py-3">
                              <input type="text" value={editVals.key}
                                onChange={(e) => setEditVals({ ...editVals, key: e.target.value.toUpperCase() })}
                                className="px-2 py-1 rounded text-sm font-mono w-full"
                                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-focus)", color: "var(--text-primary)" }} />
                            </td>
                            <td className="px-6 py-3">
                              <input type="text" value={editVals.value}
                                onChange={(e) => setEditVals({ ...editVals, value: e.target.value })}
                                className="px-2 py-1 rounded text-sm font-mono w-full"
                                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-focus)", color: "var(--text-primary)" }} />
                            </td>
                            <td className="px-6 py-3">
                              <input type="text" value={editVals.notes}
                                onChange={(e) => setEditVals({ ...editVals, notes: e.target.value })}
                                className="px-2 py-1 rounded text-sm w-full"
                                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-focus)", color: "var(--text-primary)" }} />
                            </td>
                            <td className="px-6 py-3 text-right">
                              <button onClick={() => handleUpdateVar(v.id)} className="px-2 py-1 rounded text-xs font-medium text-white mr-1 cursor-pointer"
                                style={{ background: "var(--success)" }}>Save</button>
                              <button onClick={() => setEditingId(null)} className="px-2 py-1 rounded text-xs cursor-pointer"
                                style={{ color: "var(--text-muted)" }}>Cancel</button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-2">
                                {v.isSecret && <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--warning)" }} />}
                                <code className="text-sm font-mono" style={{ color: "var(--accent)" }}>{v.key}</code>
                              </div>
                            </td>
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-2">
                                <code className="text-sm font-mono" style={{ color: "var(--text-secondary)" }}>
                                  {v.isSecret && !revealed.has(v.id) ? "••••••••" : v.value}
                                </code>
                                {v.isSecret && (
                                  <button onClick={() => toggleReveal(v.id)} className="text-xs px-1.5 py-0.5 rounded cursor-pointer"
                                    style={{ color: "var(--text-muted)", background: "var(--bg-elevated)" }}>
                                    {revealed.has(v.id) ? "hide" : "show"}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-3">
                              <span className="text-xs" style={{ color: "var(--text-muted)" }}>{v.notes}</span>
                            </td>
                            <td className="px-6 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => copyValue(v.value)} className="px-2 py-1 rounded text-xs cursor-pointer"
                                  style={{ color: "var(--text-muted)", background: "var(--bg-elevated)" }}>copy</button>
                                <button onClick={() => startEdit(v)} className="px-2 py-1 rounded text-xs cursor-pointer"
                                  style={{ color: "var(--text-muted)", background: "var(--bg-elevated)" }}>edit</button>
                                <button onClick={() => handleDeleteVar(v.id)} className="px-2 py-1 rounded text-xs cursor-pointer"
                                  style={{ color: "var(--danger)", background: "var(--bg-elevated)" }}>delete</button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                    {variables.length === 0 && (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                        {search ? "No variables match your search" : "No variables yet. Click \"+ Add Variable\" to get started."}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl" style={{ background: "var(--bg-elevated)" }}>
                  <span style={{ color: "var(--accent)" }}>&#x1F512;</span>
                </div>
                <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--text-primary)" }}>EnvVault</h2>
                <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>Select a project to manage its environment variables</p>
                <button onClick={() => setShowNewProject(true)} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer"
                  style={{ background: "var(--accent)" }}>Create Your First Project</button>
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-4 right-4 px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg z-50"
          style={{ background: toast.type === "ok" ? "var(--success)" : "var(--danger)", color: "white" }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
