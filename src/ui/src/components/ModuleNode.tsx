import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import {
  Compass,
  ArrowRight,
  Network,
  RefreshCw,
  ShieldAlert,
  Award,
} from 'lucide-react';
import type { ModuleDefinition } from '../../../schema/index.js';
import type { ModuleMetrics } from '../utils/graphMetrics.js';

export type ViewMode = 'product' | 'tech';

export interface ModuleNodeData extends Record<string, unknown> {
  module: ModuleDefinition;
  layerName: string;
  metrics: ModuleMetrics;
  highFanInThreshold: number;
  viewMode: ViewMode;
  selectionState:
    | 'none'
    | 'selected'
    | 'direct-dependent'
    | 'transitive-dependent'
    | 'direct-dependency'
    | 'dimmed';
  onExploreFlow: (moduleId: string) => void;
}

export type CustomModuleNode = Node<ModuleNodeData, 'moduleNode'>;

const HEALTH_DOT = {
  exemplary: {
    dot: 'bg-emerald-400',
    label: 'Reference Pattern',
  },
  healthy: {
    dot: 'bg-sky-400',
    label: 'Healthy',
  },
  'attention-needed': {
    dot: 'bg-amber-400',
    label: 'Attention Needed',
  },
  'critical-debt': {
    dot: 'bg-rose-500',
    label: 'High Risk',
  },
};

function ModuleNodeComponent({ data }: NodeProps<CustomModuleNode>) {
  const {
    module,
    layerName,
    metrics,
    highFanInThreshold,
    viewMode,
    selectionState,
    onExploreFlow,
  } = data;

  const isTech = viewMode === 'tech';
  const health = HEALTH_DOT[module.healthStatus];
  const isHighCoupling = metrics.fanIn >= highFanInThreshold;
  const hasSteps = module.journeySteps.length > 0;

  let containerRing = 'border-slate-800';
  let opacityClass = 'opacity-100';

  if (selectionState === 'selected') {
    containerRing = 'border-indigo-400 ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/20';
  } else if (selectionState === 'direct-dependent') {
    containerRing = 'border-amber-400 ring-2 ring-amber-500/40';
  } else if (selectionState === 'transitive-dependent') {
    containerRing = 'border-yellow-500/60';
  } else if (selectionState === 'direct-dependency') {
    containerRing = 'border-cyan-400';
  } else if (selectionState === 'dimmed') {
    opacityClass = 'opacity-25';
  } else if (isTech) {
    if (module.healthStatus === 'critical-debt' || metrics.inCycle) {
      containerRing = 'border-rose-500/70';
    } else if (isHighCoupling) {
      containerRing = 'border-purple-500/60';
    } else if (module.healthStatus === 'exemplary') {
      containerRing = 'border-emerald-500/50';
    }
  }

  return (
    <div
      className={`w-[300px] rounded-2xl border bg-slate-900/95 backdrop-blur-sm transition-all duration-200 hover:border-slate-600 ${containerRing} ${opacityClass}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-slate-400"
      />

      <div className="p-4">
        {/* Top Row: Subtle Health Indicator + Optional Layer in Tech Mode */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${health.dot}`} />
            <span className="text-[11px] font-medium text-slate-400">{health.label}</span>
          </div>

          {isTech ? (
            <span className="truncate rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
              {layerName}
            </span>
          ) : (
            module.healthStatus === 'exemplary' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                <Award className="h-3 w-3" />
                Golden Path
              </span>
            )
          )}
        </div>

        {/* Title & Product Summary */}
        <h3 className="mt-2 text-base font-bold leading-snug text-white">{module.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
          {module.summary}
        </p>

        {/* Product Entry Point Pill */}
        {module.entryPoint && (
          <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-300">
            <Compass className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate">{module.entryPoint}</span>
          </div>
        )}

        {/* Tech Mode Only: Coupling, Cycles & Debt Badges */}
        {isTech && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5 text-[10px]">
            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">
              <Network className="h-3 w-3 text-purple-400" />
              in:{metrics.fanIn} · out:{metrics.fanOut}
            </span>

            {module.technicalDebts.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-medium text-amber-300">
                <ShieldAlert className="h-3 w-3" />
                {module.technicalDebts.length} debt(s)
              </span>
            )}

            {metrics.inCycle && (
              <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 font-medium text-rose-300">
                <RefreshCw className="h-3 w-3" />
                Cycle
              </span>
            )}
          </div>
        )}

        {/* Action Footer: Drill-Down into Step-by-Step User Flow */}
        <div className="mt-3 flex items-center justify-between border-t border-slate-800/70 pt-2.5">
          <span className="text-[11px] text-slate-500">
            {hasSteps
              ? `${module.journeySteps.length} flow steps`
              : `${module.businessRules.length} rules`}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExploreFlow(module.id);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/25 hover:text-white"
          >
            {hasSteps ? 'Explore Flow' : 'View Details'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-indigo-400"
      />
    </div>
  );
}

export const ModuleNode = memo(ModuleNodeComponent);  