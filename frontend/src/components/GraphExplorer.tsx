import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import ForceGraph2D from 'react-force-graph-2d';
import { Search, Info } from 'lucide-react';
import { getFullGraph, getSubgraph, getShortestPath, getSkillGap } from '../api/client';
import type { GraphData, SkillGapResult } from '../types';

const LABEL_COLORS: Record<string, string> = {
  Career: '#6366f1',
  Skill: '#10b981',
  Program: '#f59e0b',
  FinancialAid: '#ef4444',
};

interface FGNode {
  id: string;
  name: string;
  label: string;
  color: string;
  val: number;
  description?: string;
  sector?: string;
  avg_salary?: string;
  type?: string;
  duration?: string;
}

interface FGLink {
  source: string;
  target: string;
  type: string;
}

export default function GraphExplorer() {
  const [searchParams] = useSearchParams();
  const [graphData, setGraphData] = useState<{ nodes: FGNode[]; links: FGLink[] }>({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<FGNode | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [pathFrom, setPathFrom] = useState('');
  const [pathTo, setPathTo] = useState('');
  const [pathResult, setPathResult] = useState<any>(null);
  const [pathNodeNames, setPathNodeNames] = useState<Set<string>>(new Set());
  const [pathCoreNames, setPathCoreNames] = useState<Set<string>>(new Set());
  const [skillGap, setSkillGap] = useState<SkillGapResult | null>(null);
  const [, setFocusNode] = useState('');
  const graphRef = useRef<any>(null);

  const transformGraph = useCallback((data: GraphData) => {
    const nodes: FGNode[] = data.nodes.map((n) => ({
      id: n.id,
      name: n.name,
      label: n.labels[0] || 'Unknown',
      color: LABEL_COLORS[n.labels[0]] || '#94a3b8',
      val: n.labels[0] === 'Career' ? 8 : n.labels[0] === 'Program' ? 6 : n.labels[0] === 'FinancialAid' ? 5 : 3,
      description: n.description,
      sector: n.sector,
      avg_salary: n.avg_salary,
      type: n.type,
      duration: n.duration,
    }));
    const nodeIds = new Set(nodes.map((n) => n.id));
    const links: FGLink[] = data.edges
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
      .map((e) => ({ source: e.source, target: e.target, type: e.type }));
    return { nodes, links };
  }, []);

  // Tune d3 forces for a more spread-out, elastic layout
  useEffect(() => {
    if (graphRef.current) {
      graphRef.current.d3Force('link')?.distance(80);
      graphRef.current.d3Force('charge')?.strength(-200);
      graphRef.current.d3Force('center')?.strength(0.05);
    }
  }, [graphData]);

  useEffect(() => {
    const nodeParam = searchParams.get('node');
    if (nodeParam) {
      setFocusNode(nodeParam);
      setLoading(true);
      getSubgraph(nodeParam, 2)
        .then((data) => setGraphData(transformGraph(data)))
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      setLoading(true);
      getFullGraph()
        .then((data) => setGraphData(transformGraph(data)))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [searchParams, transformGraph]);

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      getFullGraph()
        .then((data) => setGraphData(transformGraph(data)))
        .catch(console.error);
      return;
    }
    setLoading(true);
    try {
      const data = await getSubgraph(searchTerm.trim(), 2);
      setGraphData(transformGraph(data));
    } catch {
      console.error('Node not found');
    } finally {
      setLoading(false);
    }
  };

  const handleFindPath = async () => {
    if (!pathFrom || !pathTo) return;
    try {
      const result = await getShortestPath(pathFrom, pathTo);
      setPathResult(result);

      // Core path nodes (the careers in the shortest path)
      const coreNames = new Set<string>((result.path_nodes || []).map((n: any) => n.name));
      setPathCoreNames(coreNames);

      // Expanded set: path nodes + their connected skill names
      const allNames = new Set<string>(coreNames);
      if (result.node_skills) {
        for (const skills of Object.values(result.node_skills)) {
          for (const s of skills as string[]) {
            allNames.add(s);
          }
        }
      }
      setPathNodeNames(allNames);

      // Zoom graph to fit path nodes + their skills
      if (graphRef.current && allNames.size > 0) {
        setTimeout(() => {
          graphRef.current?.zoomToFit(400, 60, (node: any) => allNames.has(node.name));
        }, 100);
      }
    } catch {
      setPathResult({ error: 'No path found' });
      setPathNodeNames(new Set());
      setPathCoreNames(new Set());
    }
  };

  const handleSkillGap = async () => {
    if (!selectedNode || selectedNode.label !== 'Career') return;
    try {
      const result = await getSkillGap([], selectedNode.name);
      setSkillGap(result);
    } catch {
      console.error('Skill gap analysis failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Career Pathway Graph</h1>
          <p className="text-slate-500 text-sm mt-1">
            Powered by <span className="font-medium text-blue-600">Neo4j</span> — Explore careers, skills, programs and their relationships
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Search node */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Focus on Node</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="e.g. Data Analyst"
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <button
              onClick={handleSearch}
              className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Shortest path */}
        <div className="lg:col-span-2 bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Find Shortest Path</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={pathFrom}
              onChange={(e) => setPathFrom(e.target.value)}
              placeholder="From..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <input
              type="text"
              value={pathTo}
              onChange={(e) => setPathTo(e.target.value)}
              placeholder="To..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <button
              onClick={handleFindPath}
              className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm whitespace-nowrap"
            >
              Find
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Legend</h3>
          <div className="flex flex-wrap gap-3">
            {Object.entries(LABEL_COLORS).map(([label, color]) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xs text-slate-600">{label}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">Click a node to see details. Scroll to zoom.</p>
        </div>
      </div>

      {/* Path result */}
      {pathResult && (
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">
            Shortest Path ({pathResult.path_length} steps)
          </h3>
          {pathResult.path_nodes?.length > 0 ? (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                {pathResult.path_nodes.map((n: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-sm font-medium text-white"
                      style={{ backgroundColor: LABEL_COLORS[n.labels[0]] || '#94a3b8' }}
                    >
                      {n.name}
                    </span>
                    {i < pathResult.path_nodes.length - 1 && (
                      <span className="text-slate-400 text-xs">{pathResult.path_edges[i]?.type || '→'}</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Skill details for career nodes in the path */}
              {pathResult.node_skills && Object.keys(pathResult.node_skills).length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Skills per Career</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pathResult.path_nodes
                      .filter((n: any) => n.labels.includes('Career') && pathResult.node_skills[n.name])
                      .map((n: any) => {
                        const skills: string[] = pathResult.node_skills[n.name];
                        return (
                          <div key={n.name} className="bg-slate-50 rounded-lg p-3">
                            <p className="text-sm font-semibold text-slate-800 mb-1.5">{n.name}</p>
                            <div className="flex flex-wrap gap-1">
                              {skills.map((s: string) => (
                                <span key={s} className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700">{s}</span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                  {/* Show overlapping skills between consecutive careers */}
                  {(() => {
                    const careers = pathResult.path_nodes.filter((n: any) => n.labels.includes('Career') && pathResult.node_skills[n.name]);
                    if (careers.length < 2) return null;
                    const pairs = [];
                    for (let i = 0; i < careers.length - 1; i++) {
                      const fromSkills = new Set<string>(pathResult.node_skills[careers[i].name] || []);
                      const toSkills: string[] = pathResult.node_skills[careers[i + 1].name] || [];
                      const shared = toSkills.filter((s: string) => fromSkills.has(s));
                      const newSkills = toSkills.filter((s: string) => !fromSkills.has(s));
                      if (shared.length > 0 || newSkills.length > 0) {
                        pairs.push({ from: careers[i].name, to: careers[i + 1].name, shared, newSkills });
                      }
                    }
                    if (pairs.length === 0) return null;
                    return (
                      <div className="mt-3 border-t border-slate-100 pt-3">
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Transition Details</h4>
                        {pairs.map((p, i) => (
                          <div key={i} className="bg-white border border-slate-200 rounded-lg p-3 mb-2">
                            <p className="text-sm font-medium text-slate-700 mb-1.5">{p.from} → {p.to}</p>
                            {p.shared.length > 0 && (
                              <div className="mb-1">
                                <span className="text-xs text-slate-500">Shared skills: </span>
                                {p.shared.map((s: string) => (
                                  <span key={s} className="inline-block px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 mr-1 mb-1">{s}</span>
                                ))}
                              </div>
                            )}
                            {p.newSkills.length > 0 && (
                              <div>
                                <span className="text-xs text-slate-500">New skills needed: </span>
                                {p.newSkills.map((s: string) => (
                                  <span key={s} className="inline-block px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700 mr-1 mb-1">{s}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">No path found between these nodes.</p>
          )}
        </div>
      )}

      {/* Graph + Details side panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" style={{ height: 550 }}>
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
            </div>
          ) : (
            <ForceGraph2D
              ref={graphRef}
              graphData={graphData}
              nodeLabel="name"
              nodeColor="color"
              nodeVal="val"
              linkDirectionalArrowLength={4}
              linkDirectionalArrowRelPos={1}
              linkLabel="type"
              d3AlphaDecay={0.02}
              d3VelocityDecay={0.3}
              cooldownTicks={200}
              onNodeDragEnd={(node: any) => {
                node.fx = undefined;
                node.fy = undefined;
              }}
              linkColor={(link: any) => {
                if (pathNodeNames.size === 0) return '#cbd5e1';
                const sourceName = typeof link.source === 'object' ? link.source.name : '';
                const targetName = typeof link.target === 'object' ? link.target.name : '';
                return pathNodeNames.has(sourceName) && pathNodeNames.has(targetName) ? '#6366f1' : 'rgba(203,213,225,0.15)';
              }}
              linkWidth={(link: any) => {
                if (pathNodeNames.size === 0) return 1;
                const sourceName = typeof link.source === 'object' ? link.source.name : '';
                const targetName = typeof link.target === 'object' ? link.target.name : '';
                return pathNodeNames.has(sourceName) && pathNodeNames.has(targetName) ? 3 : 0.5;
              }}
              onNodeClick={(node: any) => {
                setSelectedNode(node);
                setSkillGap(null);
              }}
              nodeCanvasObject={(node: any, ctx, globalScale) => {
                const label = node.name;
                const fontSize = Math.max(12 / globalScale, 3);
                const isCore = pathCoreNames.size > 0 && pathCoreNames.has(node.name);
                const isContext = !isCore && pathNodeNames.size > 0 && pathNodeNames.has(node.name);
                const isDimmed = pathNodeNames.size > 0 && !pathNodeNames.has(node.name);
                ctx.font = `${fontSize}px Sans-Serif`;
                ctx.globalAlpha = isDimmed ? 0.1 : 1;
                ctx.fillStyle = node.color;
                ctx.beginPath();
                const radius = isCore ? node.val * 1.8 : isContext ? node.val * 1.2 : node.val;
                ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
                ctx.fill();
                if (isCore) {
                  ctx.strokeStyle = '#1e293b';
                  ctx.lineWidth = 3 / globalScale;
                  ctx.stroke();
                } else if (isContext) {
                  ctx.strokeStyle = node.color;
                  ctx.lineWidth = 1.5 / globalScale;
                  ctx.stroke();
                }
                ctx.fillStyle = '#1e293b';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                if (isCore || isContext || globalScale > 1.5) {
                  ctx.fillText(label, node.x, node.y + radius + fontSize);
                }
                ctx.globalAlpha = 1;
              }}
              width={undefined}
              height={550}
            />
          )}
        </div>

        {/* Details panel */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4" style={{ maxHeight: 550, overflowY: 'auto' }}>
          {selectedNode ? (
            <>
              <div>
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-xs font-medium text-white mb-2"
                  style={{ backgroundColor: selectedNode.color }}
                >
                  {selectedNode.label}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{selectedNode.name}</h3>
                {selectedNode.description && (
                  <p className="text-sm text-slate-500 mt-1">{selectedNode.description}</p>
                )}
              </div>

              {selectedNode.sector && (
                <div className="text-sm">
                  <span className="text-slate-400">Sector:</span>{' '}
                  <span className="text-slate-700 font-medium">{selectedNode.sector}</span>
                </div>
              )}
              {selectedNode.avg_salary && (
                <div className="text-sm">
                  <span className="text-slate-400">Avg Salary:</span>{' '}
                  <span className="text-green-600 font-semibold">{selectedNode.avg_salary}</span>
                </div>
              )}
              {selectedNode.type && (
                <div className="text-sm">
                  <span className="text-slate-400">Type:</span>{' '}
                  <span className="text-slate-700">{selectedNode.type}</span>
                </div>
              )}
              {selectedNode.duration && (
                <div className="text-sm">
                  <span className="text-slate-400">Duration:</span>{' '}
                  <span className="text-slate-700">{selectedNode.duration}</span>
                </div>
              )}

              {selectedNode.label === 'Career' && (
                <button
                  onClick={handleSkillGap}
                  className="w-full bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                >
                  Analyze Skill Gap
                </button>
              )}

              {skillGap && (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Match: <span className="text-indigo-600">{skillGap.match_percentage}%</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">Required Skills:</p>
                    <div className="flex flex-wrap gap-1">
                      {skillGap.required_skills.map((s) => (
                        <span
                          key={s}
                          className={`px-2 py-0.5 rounded-full text-xs ${
                            skillGap.matched_skills.includes(s)
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  {skillGap.recommended_programs.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-1">Recommended Programs:</p>
                      {skillGap.recommended_programs.map((p) => (
                        <div key={p.program} className="bg-slate-50 rounded-lg p-2 mb-1 text-xs">
                          <p className="font-medium text-slate-700">{p.program}</p>
                          <p className="text-slate-500">{p.type} • {p.duration}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Info className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-sm text-slate-400">Click a node in the graph to see its details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
