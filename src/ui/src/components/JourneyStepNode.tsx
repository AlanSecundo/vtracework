import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import {
  Compass,
  MousePointerClick,
  Cpu,
  CheckCircle2,
  BookOpen,
  ShieldAlert,
  Code2,
  GitBranch,
} from 'lucide-react';
import type { JourneyStep } from '../../../schema/index.js';

export interface JourneyStepNodeData extends Record<string, unknown> {
  step: JourneyStep;
  isTechMode: boolean;
  isSelected: boolean;
}

export type CustomJourneyStepNode = Node<JourneyStepNodeData, 'journeyStepNode'>;

const STAGE_CONFIG = {
  'entry-point': {
    label: 'Entry Point',
    icon: Compass,
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    accentBorder: 'border-sky-500/50',
  },
  'user-trigger': {
    label: 'User Trigger',
    icon: MousePointerClick,
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    accentBorder: 'border-indigo-500/50',
  },
  'system-step': {
    label: 'System Action',
    icon: Cpu,
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    accentBorder: 'border-purple-500/50',
  },
  outcome: {
    label: 'Outcome',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    accentBorder: 'border-emerald-500/50',
  },
  branch: {
    label: 'Condition / Branch',
    icon: GitBranch,
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    accentBorder: 'border-amber-500/50',
  },
};

function JourneyStepNodeComponent({ data }: NodeProps<CustomJourneyStepNode>) {
  const { step, isTechMode, isSelected } = data;
  const stage = STAGE_CONFIG[step.stage];
  const StageIcon = stage.icon;

  const hasDebts = step.technicalDebtIds.length > 0;
  const hasRules = step.businessRuleIds.length > 0;

  return (
    <div
      className={`w-[290px] rounded-xl border bg-slate-900/95 p-4 backdrop-blur-sm transition-all duration-200 ${
        isSelected
          ? 'border-indigo-400 ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/20'
          : hasDebts
          ? 'border-amber-500/60 hover:border-amber-400'
          : `${stage.accentBorder} hover:border-slate-500`
      }`}
    >
      {/* Left Handle (Incoming flow step) */}
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-slate-400"
      />

      {/* Stage Header */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${stage.badgeClass}`}
        >
          <StageIcon className="h-3 w-3" />
          {stage.label}
        </span>

        {/* Contextual Rule / Debt Indicators */}
        <div className="flex items-center gap-1.5">
          {hasRules && (
            <span
              title={`${step.businessRuleIds.length} Business Rule(s) active here`}
              className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300"
            >
              <BookOpen className="h-3 w-3" />
              {step.businessRuleIds.length}
            </span>
          )}
          {hasDebts && (
            <span
              title={`${step.technicalDebtIds.length} Known Technical Debt(s) in this step`}
              className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/40"
            >
              <ShieldAlert className="h-3 w-3" />
              {step.technicalDebtIds.length}
            </span>
          )}
        </div>
      </div>

      {/* Human-Friendly Step Title & Description */}
      <h4 className="mt-2.5 text-sm font-bold leading-snug text-white">{step.title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{step.userDescription}</p>

      {/* Optional Technical Detail (Shown in Tech Mode or if helpful) */}
      {isTechMode && step.technicalDetail && (
        <div className="mt-2.5 rounded-lg border border-slate-800 bg-slate-950/80 p-2 font-mono text-[11px] text-indigo-300">
          <div className="mb-0.5 flex items-center gap-1 text-[9px] uppercase tracking-wider text-slate-500">
            <Code2 className="h-3 w-3" />
            Implementation
          </div>
          {step.technicalDetail}
        </div>
      )}

      {/* Right Handle (Outgoing flow step) */}
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-indigo-400"
      />
    </div>
  );
}

export const JourneyStepNode = memo(JourneyStepNodeComponent);