export interface OsopNode { id: string; type: string; name: string; }
export interface OsopEdge { from: string; to: string; mode: string; label?: string; }

export function parseOsopYaml(yaml: string) {
  const nodes: OsopNode[] = [];
  const edges: OsopEdge[] = [];

  const nodeRe = /- id: "([^"]+)"\s*\n\s*type: "([^"]+)"(?:\s*\n\s*subtype: "[^"]*")?(?:\s*\n\s*name: "([^"]*)")?/g;
  let m;
  while ((m = nodeRe.exec(yaml)) !== null) nodes.push({ id: m[1], type: m[2], name: m[3] || m[1] });

  const edgeRe = /- from: "([^"]+)"\s*\n\s*to: "([^"]+)"\s*\n\s*mode: "([^"]+)"(?:\s*\n\s*(?:when|label): "([^"]*)")?/g;
  while ((m = edgeRe.exec(yaml)) !== null) edges.push({ from: m[1], to: m[2], mode: m[3], label: m[4] });

  const nameMatch = yaml.match(/^name:\s*"?([^"\n]+)"?/m);
  const descMatch = yaml.match(/^description:\s*"?([^"\n]+)"?/m);

  return { nodes, edges, name: nameMatch?.[1] || "Workflow", description: descMatch?.[1] || "" };
}

export const TYPE_COLORS: Record<string, string> = {
  human: "#3B82F6", agent: "#8B5CF6", api: "#10B981", cli: "#F59E0B",
  db: "#06B6D4", system: "#64748B", cicd: "#F97316", mcp: "#6366F1",
  infra: "#14B8A6", data: "#059669", git: "#EF4444", docker: "#0EA5E9",
};
