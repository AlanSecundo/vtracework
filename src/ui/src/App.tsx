import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  MarkerType,
  type Node,
  type Edge,
  type NodeMouseHandler,
} from '@xyflow/react';
import {
  Search,
  Map as MapIcon,
  Code2,
  ChevronRight,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  GitFork,
} from 'lucide-react';
import type { LoadedArchitecture } from '../../cli/loader.js';
import type { JourneyStep, FeatureFlow } from '../../schema/index.js';
import {
  ModuleNode,
  type CustomModuleNode,
  type ViewMode,
} from './components/ModuleNode.js';
import {
  JourneyStepNode,
  type CustomJourneyStepNode,
} from './components/JourneyStepNode.js';
import { DocSidebar } from './components/DocSidebar.js';
import { computeGraphMetrics, getBlastRadius } from './utils/graphMetrics.js';
import { layoutElements } from './utils/elkLayout.js';

const nodeTypes = {
  moduleNode: ModuleNode,
  journeyStepNode: JourneyStepNode,
};

function VtraceworkWorkspace() {
  const [data, setData] = useState<LoadedArchitecture | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { setCenter, fitView } = useReactFlow();

  // Level 1 (System Map) vs Level 2 (Feature Flow Drill-Down)
  const [focusedModuleId, setFocusedModuleId] = useState<string | null>(null);
  const [activeFlowId, setActiveFlowId] = useState<string | null>(null);

  // Sidebar Selection State
  const [sidebarModuleId, setSidebarModuleId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  // Filters & Progressive Disclosure Toggle
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('product');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  // Tracks which view/flow already had its camera positioned so clicking cards doesn't reset pan/zoom
  const lastFocusedFlowKey = useRef<string | null>(null);

  const fetchArchitecture = useCallback(async () => {
    const res = await fetch('/api/architecture');
    const json: LoadedArchitecture = await res.json();
    setData(json);
    setLastUpdated(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    fetchArchitecture();
    const events = new EventSource('/api/events');
    events.addEventListener('reload', () => {
      fetchArchitecture();
    });
    return () => events.close();
  }, [fetchArchitecture]);

  const metricsMap = useMemo(() => {
    if (!data) return new Map();
    return computeGraphMetrics(data.modules);
  }, [data]);

  const focusedModule = useMemo(
    () => data?.modules.find((m) => m.id === focusedModuleId) ?? null,
    [data, focusedModuleId]
  );

  // Normalize module flows (supports new `flows[]` and legacy `journeySteps[]`)
  const moduleFlows: FeatureFlow[] = useMemo(() => {
    if (!focusedModule) return [];
    if (focusedModule.flows && focusedModule.flows.length > 0) {
      return focusedModule.flows;
    }
    if (focusedModule.journeySteps && focusedModule.journeySteps.length > 0) {
      return [
        {
          id: 'default-flow',
          name: 'Main User Flow',
          steps: focusedModule.journeySteps,
        },
      ];
    }
    return [];
  }, [focusedModule]);

  const activeFlow: FeatureFlow | null = useMemo(() => {
    if (moduleFlows.length === 0) return null;
    return moduleFlows.find((f) => f.id === activeFlowId) ?? moduleFlows[0];
  }, [moduleFlows, activeFlowId]);

  const sidebarModule = useMemo(
    () => data?.modules.find((m) => m.id === sidebarModuleId) ?? null,
    [data, sidebarModuleId]
  );

  const selectedStep: JourneyStep | null = useMemo(() => {
    if (!activeFlow || !selectedStepId) return null;
    return activeFlow.steps.find((s: JourneyStep) => s.id === selectedStepId) ?? null;
  }, [activeFlow, selectedStepId]);

  const filteredModules = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.modules;

    return data.modules.filter((mod) => {
      return (
        mod.name.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q) ||
        (mod.entryPoint?.toLowerCase().includes(q) ?? false) ||
        mod.businessRules.some((r) => r.title.toLowerCase().includes(q)) ||
        mod.technicalDebts.some((d) => d.title.toLowerCase().includes(q))
      );
    });
  }, [data, searchQuery]);

  const blastRadius = useMemo(() => {
    if (!sidebarModuleId || !data || focusedModuleId) return null;
    return getBlastRadius(sidebarModuleId, data.modules, metricsMap);
  }, [sidebarModuleId, data, metricsMap, focusedModuleId]);

  const handleExploreFlow = useCallback((moduleId: string) => {
    setFocusedModuleId(moduleId);
    setActiveFlowId(null);
    setSidebarModuleId(moduleId);
    setSelectedStepId(null);
  }, []);

  const handleBackToSystemMap = useCallback(() => {
    setFocusedModuleId(null);
    setActiveFlowId(null);
    setSelectedStepId(null);
  }, []);

  // Build Graph (Level 1 System Map OR Level 2 Branching Feature Flows)
  useEffect(() => {
    if (!data) return;

    // =========================================================
    // LEVEL 2: FEATURE FLOW (Entry Point -> Branches -> Outcomes)
    // =========================================================
    if (focusedModule && activeFlow) {
      const steps = activeFlow.steps;
      const stepNodes: CustomJourneyStepNode[] = steps.map((step: JourneyStep) => ({
        id: step.id,
        type: 'journeyStepNode',
        position: { x: 0, y: 0 },
        width: 290,
        height: viewMode === 'tech' && step.technicalDetail ? 200 : 150,
        data: {
          step,
          isTechMode: viewMode === 'tech',
          isSelected: step.id === selectedStepId,
        },
      }));

      const stepEdges: Edge[] = [];
      for (const step of steps) {
        const transitions =
          step.transitions && step.transitions.length > 0
            ? step.transitions
            : step.nextStepIds.map((targetStepId: string) => ({
                targetStepId,
                condition: undefined,
                type: 'default' as const,
              }));

        for (const tr of transitions) {
          const edgeColor =
            tr.type === 'error'
              ? '#f43f5e'
              : tr.type === 'conditional'
              ? '#f59e0b'
              : '#818cf8';

          stepEdges.push({
            id: `${step.id}->${tr.targetStepId}-${tr.condition ?? 'default'}`,
            source: step.id,
            target: tr.targetStepId,
            label: tr.condition,
            animated: tr.type === 'default',
            style: {
              stroke: edgeColor,
              strokeWidth: tr.condition ? 2.2 : 1.8,
              strokeDasharray: tr.type === 'error' ? '5 4' : undefined,
            },
            labelStyle: {
              fill: tr.type === 'error' ? '#fda4af' : '#fde68a',
              fontSize: 11,
              fontWeight: 600,
            },
            labelBgStyle: {
              fill: '#0f172a',
              fillOpacity: 0.92,
            },
            labelBgPadding: [6, 4],
            labelBgBorderRadius: 6,
            markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor },
          });
        }
      }

      layoutElements(stepNodes, stepEdges, 'RIGHT').then(({ nodes: lNodes, edges: lEdges }) => {
        setNodes(lNodes);
        setEdges(lEdges);

        const currentFlowKey = `${focusedModule.id}:${activeFlow.id}`;
        if (lastFocusedFlowKey.current !== currentFlowKey) {
          lastFocusedFlowKey.current = currentFlowKey;

          const startNode =
            lNodes.find(
              (n) => (n.data as CustomJourneyStepNode['data']).step.stage === 'entry-point'
            ) ?? lNodes[0];

          if (startNode) {
            requestAnimationFrame(() => {
              setCenter(startNode.position.x + 280, startNode.position.y + 120, {
                zoom: 0.92,
                duration: 350,
              });
            });
          }
        }
      });
      return;
    }

    // =========================================================
    // LEVEL 1: SYSTEM MAP
    // =========================================================
    const visibleIds = new Set(filteredModules.map((m) => m.id));
    const layerMap = new Map(data.config.layers.map((l) => [l.id, l]));

    const rawNodes: CustomModuleNode[] = filteredModules.map((mod) => {
      const layer = layerMap.get(mod.layerId);
      const metrics = metricsMap.get(mod.id)!;

      let selectionState: CustomModuleNode['data']['selectionState'] = 'none';
      if (sidebarModuleId && blastRadius) {
        if (mod.id === sidebarModuleId) selectionState = 'selected';
        else if (blastRadius.directDependents.has(mod.id)) selectionState = 'direct-dependent';
        else if (blastRadius.transitiveDependents.has(mod.id)) selectionState = 'transitive-dependent';
        else if (blastRadius.directDependencies.has(mod.id)) selectionState = 'direct-dependency';
        else selectionState = 'dimmed';
      }

      return {
        id: mod.id,
        type: 'moduleNode',
        position: { x: 0, y: 0 },
        width: 300,
        height: viewMode === 'tech' ? 235 : 195,
        layerOrder: layer?.order ?? 99,
        data: {
          module: mod,
          layerName: layer?.name ?? mod.layerId,
          metrics,
          highFanInThreshold: data.config.couplingThresholds.highFanIn,
          viewMode,
          selectionState,
          onExploreFlow: handleExploreFlow,
        },
      };
    });

    const rawEdges: Edge[] = [];

    if (viewMode === 'product') {
      for (const sourceMod of filteredModules) {
        for (const targetId of sourceMod.navigatesTo) {
          if (!visibleIds.has(targetId)) continue;
          const isHighlighted =
            sidebarModuleId === sourceMod.id || sidebarModuleId === targetId;

          rawEdges.push({
            id: `nav-${sourceMod.id}->${targetId}`,
            source: sourceMod.id,
            target: targetId,
            animated: isHighlighted,
            style: {
              stroke: isHighlighted ? '#38bdf8' : '#475569',
              strokeWidth: isHighlighted ? 2.5 : 1.5,
              opacity: sidebarModuleId && !isHighlighted ? 0.2 : 1,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: isHighlighted ? '#38bdf8' : '#475569',
            },
          });
        }
      }
    } else {
      for (const sourceMod of filteredModules) {
        for (const dep of sourceMod.dependencies) {
          if (!visibleIds.has(dep.targetModuleId)) continue;
          const isHighlighted =
            sidebarModuleId === sourceMod.id || sidebarModuleId === dep.targetModuleId;

          const strokeColor = !dep.isHealthy
            ? '#f43f5e'
            : isHighlighted
            ? '#818cf8'
            : dep.type === 'event'
            ? '#34d399'
            : '#475569';

          rawEdges.push({
            id: `dep-${sourceMod.id}->${dep.targetModuleId}`,
            source: sourceMod.id,
            target: dep.targetModuleId,
            label: isHighlighted ? dep.purpose : undefined,
            animated: dep.type === 'event' || isHighlighted,
            style: {
              stroke: strokeColor,
              strokeWidth: isHighlighted ? 2.5 : 1.5,
              strokeDasharray: dep.type === 'event' ? '6 4' : undefined,
              opacity: sidebarModuleId && !isHighlighted ? 0.15 : 1,
            },
            labelStyle: { fill: '#e2e8f0', fontSize: 10 },
            labelBgStyle: { fill: '#0f172a', fillOpacity: 0.9 },
            markerEnd: { type: MarkerType.ArrowClosed, color: strokeColor },
          });
        }
      }
    }

    layoutElements(rawNodes, rawEdges, 'DOWN').then(({ nodes: lNodes, edges: lEdges }) => {
      setNodes(lNodes);
      setEdges(lEdges);

      if (lastFocusedFlowKey.current !== 'system-map') {
        lastFocusedFlowKey.current = 'system-map';
        requestAnimationFrame(() => {
          fitView({ padding: 0.2, duration: 300 });
        });
      }
    });
  }, [
    data,
    focusedModule,
    activeFlow,
    filteredModules,
    metricsMap,
    sidebarModuleId,
    selectedStepId,
    blastRadius,
    viewMode,
    handleExploreFlow,
    setNodes,
    setEdges,
    setCenter,
    fitView,
  ]);

  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      if (focusedModule) {
        setSelectedStepId(node.id);
        setSidebarModuleId(focusedModule.id);
      } else {
        setSidebarModuleId(node.id);
        setSelectedStepId(null);
      }
    },
    [focusedModule]
  );

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      if (!focusedModule) {
        handleExploreFlow(node.id);
      }
    },
    [focusedModule, handleExploreFlow]
  );

  const onPaneClick = useCallback(() => {
    if (focusedModule) {
      setSelectedStepId(null);
    } else {
      setSidebarModuleId(null);
    }
  }, [focusedModule]);

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-slate-400">
        Loading Vtracework...
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Navigation & Progressive Disclosure Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-slate-900/90 px-5 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBackToSystemMap}
            className="flex items-center gap-2 text-left transition hover:opacity-80"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">
              VT
            </div>
            <div>
              <h1 className="text-sm font-bold text-white">{data.config.projectName}</h1>
              <p className="text-[11px] text-slate-400">System Journey Map</p>
            </div>
          </button>

          {focusedModule && (
            <>
              <ChevronRight className="h-4 w-4 text-slate-600" />
              <div className="flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1">
                <span className="text-xs font-bold text-indigo-200">{focusedModule.name}</span>
                <button
                  type="button"
                  onClick={handleBackToSystemMap}
                  className="ml-1 inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Back to Map
                </button>
              </div>
            </>
          )}
        </div>

        {/* Center: Search (Level 1) OR Flow Switcher Tabs (Level 2) */}
        {!focusedModule ? (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a feature, screen, or rule..."
              className="w-64 rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        ) : (
          moduleFlows.length > 1 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 p-1 text-xs">
              <GitFork className="ml-1.5 h-3.5 w-3.5 text-indigo-400" />
              {moduleFlows.map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => {
                    setActiveFlowId(fl.id);
                    setSelectedStepId(null);
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    activeFlow?.id === fl.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fl.name}
                </button>
              ))}
            </div>
          )
        )}

        {/* Right: Audience Lens Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('product')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                viewMode === 'product'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Product Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tech')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                viewMode === 'tech'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Tech X-Ray
            </button>
          </div>

          <span
            title="Live-reloading when .vtracework/*.json changes"
            className="hidden items-center gap-1 text-[10px] text-slate-500 xl:inline-flex"
          >
            <RefreshCw className="h-3 w-3 text-emerald-500" />
            {lastUpdated}
          </span>
        </div>
      </header>

      {/* Validation Warning Banner */}
      {data.issues.length > 0 && (
        <div className="flex items-center justify-between border-b border-rose-500/40 bg-rose-950/60 px-5 py-2 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong>{data.issues.length} file(s)</strong> need attention: {data.issues[0].file} —{' '}
              {data.issues[0].errors[0]}
            </span>
          </div>
          <span className="font-mono text-[11px] text-rose-300">Run `npx vtracework validate`</span>
        </div>
      )}

      {/* Main Canvas + Contextual Sidebar */}
      <div className="relative flex flex-1 overflow-hidden">
        <div className="flex-1">
          {focusedModule && moduleFlows.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-semibold text-slate-300">
                No detailed flows mapped for "{focusedModule.name}" yet.
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Ask your AI assistant to map the <code>flows</code> (including conditional branches
                like Create vs Edit and error paths) for this feature.
              </p>
              <button
                type="button"
                onClick={handleBackToSystemMap}
                className="mt-4 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
              >
                ← Return to System Map
              </button>
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              onNodeDoubleClick={onNodeDoubleClick}
              onPaneClick={onPaneClick}
              nodeTypes={nodeTypes}
              minZoom={0.2}
              maxZoom={1.5}
            >
              <Background color="#1e293b" gap={20} size={1} />
              <Controls className="!border-slate-800 !bg-slate-900 !text-slate-200 [&>button]:!border-slate-800 [&>button]:!bg-slate-900 [&>button:hover]:!bg-slate-800" />
              <MiniMap
                nodeColor="#334155"
                maskColor="rgba(2, 6, 23, 0.75)"
                className="!border-slate-800 !bg-slate-900"
              />
            </ReactFlow>
          )}
        </div>

        {/* Documentation Sidebar */}
        <DocSidebar
          module={sidebarModule}
          activeStep={selectedStep}
          metrics={sidebarModuleId ? metricsMap.get(sidebarModuleId) ?? null : null}
          allModules={data.modules}
          highFanInThreshold={data.config.couplingThresholds.highFanIn}
          isTechMode={viewMode === 'tech'}
          onClose={() => {
            setSidebarModuleId(null);
            setSelectedStepId(null);
          }}
          onSelectStep={(stepId) => setSelectedStepId(stepId)}
          onExploreFlow={handleExploreFlow}
          onNavigateToModule={(targetId) => {
            setFocusedModuleId(null);
            setSidebarModuleId(targetId);
            setSelectedStepId(null);
          }}
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <VtraceworkWorkspace />
    </ReactFlowProvider>
  );
}