import { useState } from "react";
import { parseOsopYaml, TYPE_COLORS, OsopNode, OsopEdge } from "./parser";
import "./styles.css";

const SAMPLE = `osop_version: "1.0"
id: "content-review"
name: "Content Review Pipeline"
description: "AI generates content, human reviews, publishes."

nodes:
  - id: "brief"
    type: "human"
    name: "Creative Brief"
  - id: "generate"
    type: "agent"
    name: "AI Draft"
  - id: "review"
    type: "human"
    name: "Editor Review"
  - id: "publish"
    type: "api"
    name: "Publish"

edges:
  - from: "brief"
    to: "generate"
    mode: "sequential"
  - from: "generate"
    to: "review"
    mode: "sequential"
  - from: "review"
    to: "publish"
    mode: "conditional"
    label: "approved"
  - from: "review"
    to: "generate"
    mode: "fallback"
    label: "needs revision"`;

const NODE_W = 180;
const NODE_H = 56;
const GAP_X = 80;
const GAP_Y = 90;

function computePositions(nodes: OsopNode[], edges: OsopEdge[]) {
  // Simple topological column assignment
  const colMap: Record<string, number> = {};
  const visited = new Set<string>();

  function assignCol(id: string, col: number) {
    if (visited.has(id)) return;
    visited.add(id);
    colMap[id] = Math.max(colMap[id] ?? 0, col);
    for (const e of edges.filter((e) => e.from === id)) {
      assignCol(e.to, col + 1);
    }
  }

  // Find roots (no incoming edges)
  const hasIncoming = new Set(edges.map((e) => e.to));
  const roots = nodes.filter((n) => !hasIncoming.has(n.id));
  if (roots.length === 0 && nodes.length > 0) roots.push(nodes[0]);

  for (const r of roots) assignCol(r.id, 0);
  for (const n of nodes) if (!(n.id in colMap)) colMap[n.id] = 0;

  // Group by column
  const cols: Record<number, string[]> = {};
  for (const [id, c] of Object.entries(colMap)) {
    if (!cols[c]) cols[c] = [];
    cols[c].push(id);
  }

  const positions: Record<string, { x: number; y: number }> = {};
  for (const [c, ids] of Object.entries(cols)) {
    for (let r = 0; r < ids.length; r++) {
      positions[ids[r]] = {
        x: Number(c) * (NODE_W + GAP_X) + 40,
        y: r * (NODE_H + GAP_Y) + 60,
      };
    }
  }
  return positions;
}

export default function App() {
  const [yaml, setYaml] = useState(SAMPLE);
  const [result, setResult] = useState<ReturnType<typeof parseOsopYaml> | null>(null);

  function visualize() {
    setResult(parseOsopYaml(yaml));
  }

  const positions = result ? computePositions(result.nodes, result.edges) : {};
  const maxX = Math.max(0, ...Object.values(positions).map((p) => p.x)) + NODE_W + 60;
  const maxY = Math.max(0, ...Object.values(positions).map((p) => p.y)) + NODE_H + 60;

  return (
    <div className="app">
      <header>
        <h1>OSOP Workflow Visualizer</h1>
        <p>Paste .osop YAML to generate a workflow diagram for Canva</p>
      </header>

      <div className="main">
        {/* Input */}
        <div className="panel input-panel">
          <h3>YAML Input</h3>
          <textarea value={yaml} onChange={(e) => setYaml(e.target.value)} spellCheck={false} />
          <div className="actions">
            <button className="primary" onClick={visualize}>Visualize</button>
            <button className="secondary" onClick={() => setYaml("")}>Clear</button>
          </div>
        </div>

        {/* Preview */}
        <div className="panel preview-panel">
          <h3>{result ? result.name : "Preview"}</h3>
          {result && result.nodes.length > 0 ? (
            <>
              <div className="svg-container">
                <svg width={maxX} height={maxY} viewBox={`0 0 ${maxX} ${maxY}`}>
                  {/* Edges */}
                  {result.edges.map((e, i) => {
                    const from = positions[e.from];
                    const to = positions[e.to];
                    if (!from || !to) return null;
                    const x1 = from.x + NODE_W;
                    const y1 = from.y + NODE_H / 2;
                    const x2 = to.x;
                    const y2 = to.y + NODE_H / 2;
                    const mx = (x1 + x2) / 2;
                    const color = e.mode === "fallback" ? "#EF4444" : e.mode === "conditional" ? "#F59E0B" : e.mode === "parallel" ? "#6366F1" : "#94A3B8";
                    const dash = e.mode === "conditional" || e.mode === "loop" ? "6 3" : e.mode === "fallback" ? "4 4" : "";
                    return (
                      <g key={i}>
                        <path d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" stroke={color} strokeWidth={2} strokeDasharray={dash} markerEnd="url(#arrow)" />
                        {(e.label || e.mode !== "sequential") && (
                          <text x={mx} y={Math.min(y1, y2) - 6} textAnchor="middle" fontSize={10} fill={color}>{e.label || e.mode}</text>
                        )}
                      </g>
                    );
                  })}
                  {/* Arrow marker */}
                  <defs>
                    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#94A3B8" />
                    </marker>
                  </defs>
                  {/* Nodes */}
                  {result.nodes.map((n) => {
                    const pos = positions[n.id];
                    if (!pos) return null;
                    const fill = TYPE_COLORS[n.type] || "#94A3B8";
                    return (
                      <g key={n.id}>
                        <rect x={pos.x} y={pos.y} width={NODE_W} height={NODE_H} rx={10} fill={fill + "20"} stroke={fill} strokeWidth={2} />
                        <text x={pos.x + NODE_W / 2} y={pos.y + 24} textAnchor="middle" fontSize={13} fontWeight={600} fill="#1e293b">{n.name}</text>
                        <text x={pos.x + NODE_W / 2} y={pos.y + 42} textAnchor="middle" fontSize={10} fill="#64748b">{n.type}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="actions">
                <button className="primary" onClick={() => {
                  const svg = document.querySelector(".svg-container svg");
                  if (svg) navigator.clipboard.writeText(svg.outerHTML);
                }}>Copy SVG</button>
                <button className="secondary" onClick={() => navigator.clipboard.writeText(yaml)}>Copy YAML</button>
              </div>
              <div className="stats">
                {result.nodes.length} nodes · {result.edges.length} edges · {new Set(result.nodes.map((n) => n.type)).size} types
              </div>
            </>
          ) : (
            <div className="empty">Click "Visualize" to render the workflow</div>
          )}
        </div>
      </div>

      <footer>
        <a href="https://github.com/Archie0125/osop-spec" target="_blank" rel="noreferrer">OSOP Spec</a> ·
        <a href="https://osop-editor.vercel.app" target="_blank" rel="noreferrer">Visual Editor</a> ·
        <a href="https://www.canva.dev/docs/apps/" target="_blank" rel="noreferrer">Canva Apps SDK</a>
      </footer>
    </div>
  );
}
