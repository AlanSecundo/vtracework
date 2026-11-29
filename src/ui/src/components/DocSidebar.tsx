import { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import {
  X,
  BookOpen,
  ShieldAlert,
  Lock,
  Network,
  Award,
  AlertTriangle,
  OctagonAlert,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownLeft,
  Radio,
  FolderGit2,
  ChevronRight,
  Wrench,
  Compass,
  Play,
  Code2,
} from 'lucide-react';
import type { ModuleDefinition, JourneyStep } from '../../../schema/index.js';
import type { ModuleMetrics } from '../utils/graphMetrics.js';

interface DocSidebarProps {
  module: ModuleDefinition | null;
  activeStep: JourneyStep | null;
  metrics: ModuleMetrics | null;
  allModules: ModuleDefinition[];
  highFanInThreshold: number;
  isTechMode: boolean;
  onClose: () => void;
  onSelectStep: (stepId: string | null) => void;
  onExploreFlow: (moduleId: string) => void;
  onNavigateToModule: (moduleId: string) => void;
}

type TabKey = 'overview' | 'rules' | 'debts' | 'coupling';

const SEVERITY_STYLES = {
  low: 'bg-slate-800 text-slate-300 border-slate-700',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  critical: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
};

export function DocSidebar({
  module,
  activeStep,
  metrics,
  allModules,
  highFanInThreshold,
  isTechMode,
  onClose,
  onSelectStep,
  onExploreFlow,
  onNavigateToModule,
}: DocSidebarProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  useEffect(() => {
    setActiveTab('overview');
  }, [module?.id, activeStep?.id]);

  if (!module || !metrics) return null;

  const isHighFanIn = metrics.fanIn >= highFanInThreshold;

  // Filter rules & debts to the selected Journey Step when one is active
  const scopedBusinessRules = activeStep
    ? module.businessRules.filter((r) => activeStep.businessRuleIds.includes(r.id))
    : module.businessRules;

  const scopedDebts = activeStep
    ? module.technicalDebts.filter((d) => activeStep.technicalDebtIds.includes(d.id))
    : module.technicalDebts;

  return (
    <aside className="flex h-full w-[480px] max-w-[92vw] flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-950/60 p-5">
        {activeStep ? (
          <div className="mb-2 flex items-center gap-1.5 text-xs text-indigo-400">
            <button
              type="button"
              onClick={() => onSelectStep(null)}
              className="font-medium hover:underline"
            >
              {module.name}
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-semibold text-indigo-300">
              {activeStep.stage}
            </span>
          </div>
        ) : (
          module.entryPoint && (
            <div className="mb-1.5 flex items-center gap-1.5 text-xs text-sky-400">
              <Compass className="h-3.5 w-3.5" />
              <span>{module.entryPoint}</span>
            </div>
          )
        )}

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              {activeStep ? activeStep.title : module.name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {activeStep ? activeStep.userDescription : module.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick CTA to open Step-by-Step Flow if not already inside */}
        {!activeStep && module.journeySteps.length > 0 && (
          <button
            type="button"
            onClick={() => onExploreFlow(module.id)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <Play className="h-3.5 w-3.5" />
            Open Step-by-Step User Flow ({module.journeySteps.length} steps)
          </button>
        )}

        {/* High Coupling Alert (Tech Mode) */}
        {isTechMode && !activeStep && (isHighFanIn || metrics.inCycle) && (
          <div className="mt-3 rounded-lg border border-purple-500/40 bg-purple-500/10 p-2.5 text-xs text-purple-200">
            <div className="flex items-center gap-1.5 font-semibold text-purple-300">
              <Network className="h-4 w-4 shrink-0" />
              {metrics.inCycle
                ? 'Circular Dependency Detected!'
                : `Shared Core Hub (Used by ${metrics.fanIn} features)`}
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/40 px-3 pt-2">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
            activeTab === 'overview'
              ? 'border-indigo-400 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Overview
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rules')}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
            activeTab === 'rules'
              ? 'border-indigo-400 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Lock className="h-3.5 w-3.5" />
          Rules
          <span className="rounded-full bg-slate-800 px-1.5 text-[10px]">
            {scopedBusinessRules.length + (activeStep ? 0 : module.constraints.length)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('debts')}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
            activeTab === 'debts'
              ? 'border-indigo-400 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Known Issues
          {scopedDebts.length > 0 && (
            <span className="rounded-full bg-amber-500/20 px-1.5 text-[10px] font-semibold text-amber-300">
              {scopedDebts.length}
            </span>
          )}
        </button>

        {!activeStep && (
          <button
            type="button"
            onClick={() => setActiveTab('coupling')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
              activeTab === 'coupling'
                ? 'border-indigo-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Connections
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm">
        {/* ================= TAB 1: OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <>
            {activeStep ? (
              <div className="space-y-4">
                {activeStep.technicalDetail && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                      <Code2 className="h-3.5 w-3.5" />
                      How It Works Under the Hood
                    </div>
                    <p className="font-mono text-xs leading-relaxed text-slate-300">
                      {activeStep.technicalDetail}
                    </p>
                    {activeStep.sourceFile && (
                      <code className="mt-2 block text-[11px] text-slate-500">
                        File: {activeStep.sourceFile}
                      </code>
                    )}
                  </div>
                )}

                {scopedDebts.length > 0 && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
                    <div className="text-xs font-bold text-amber-300">
                      ⚠ {scopedDebts.length} Known Issue(s) in this step
                    </div>
                    <p className="mt-1 text-xs text-amber-100/90">{scopedDebts[0].title}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('debts')}
                      className="mt-2 text-xs font-semibold text-amber-300 underline"
                    >
                      View containment rules →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {module.architecturalNotes && (
                  <div
                    className={`rounded-xl border p-3.5 ${
                      module.healthStatus === 'exemplary'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                        : module.healthStatus === 'critical-debt'
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-100'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                      {module.healthStatus === 'exemplary' ? (
                        <>
                          <Award className="h-4 w-4 text-emerald-400" />
                          Reference Pattern
                        </>
                      ) : module.healthStatus === 'critical-debt' ? (
                        <>
                          <OctagonAlert className="h-4 w-4 text-rose-400" />
                          High-Risk Area
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-amber-400" />
                          Team Note
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                      {module.architecturalNotes}
                    </p>
                  </div>
                )}

                {/* Step-by-Step Summary List */}
                {module.journeySteps.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      User Flow Steps ({module.journeySteps.length})
                    </h4>
                    <div className="space-y-2">
                      {module.journeySteps.map((step, index) => (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => onSelectStep(step.id)}
                          className="flex w-full items-start justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-left transition hover:border-indigo-500/50 hover:bg-slate-800/60"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">
                                {index + 1}
                              </span>
                              <span className="text-xs font-bold text-white">{step.title}</span>
                            </div>
                            <p className="mt-1 pl-6 text-xs text-slate-400">
                              {step.userDescription}
                            </p>
                          </div>
                          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="prose prose-invert prose-sm max-w-none prose-headings:text-slate-100 prose-p:text-slate-300 prose-code:rounded prose-code:bg-slate-800 prose-code:px-1 prose-code:py-0.5 prose-code:text-indigo-300">
                  <Markdown>{module.overviewMarkdown}</Markdown>
                </div>

                {isTechMode && (
                  <div>
                    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <FolderGit2 className="h-3.5 w-3.5" />
                      Codebase Paths
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {module.paths.map((p) => (
                        <code
                          key={p}
                          className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-300"
                        >
                          {p}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ================= TAB 2: RULES & GUARDRAILS ================= */}
        {activeTab === 'rules' && (
          <>
            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Business & UI Rules ({scopedBusinessRules.length})
              </h4>
              {scopedBusinessRules.length === 0 ? (
                <p className="text-xs text-slate-500">No business rules linked to this scope.</p>
              ) : (
                <div className="space-y-2.5">
                  {scopedBusinessRules.map((br) => (
                    <div
                      key={br.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                    >
                      <div className="font-mono text-[10px] font-bold text-sky-400">{br.id}</div>
                      <h5 className="mt-0.5 text-xs font-bold text-white">{br.title}</h5>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {br.description}
                      </p>
                      {br.rationale && (
                        <p className="mt-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                          <strong className="text-slate-300">Why:</strong> {br.rationale}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!activeStep && module.constraints.length > 0 && (
              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-400">
                  <Lock className="h-3.5 w-3.5" />
                  Guardrails — What NOT To Do ({module.constraints.length})
                </h4>
                <div className="space-y-2.5">
                  {module.constraints.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5"
                    >
                      <p className="text-xs font-semibold text-white">{c.rule}</p>
                      <p className="mt-1 text-xs text-slate-300">{c.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isTechMode && !activeStep && module.events.length > 0 && (
              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  <Radio className="h-3.5 w-3.5" />
                  Events & Signals ({module.events.length})
                </h4>
                <div className="space-y-2">
                  {module.events.map((ev, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <code className="font-mono text-xs font-bold text-indigo-300">
                          {ev.name}
                        </code>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                          {ev.direction}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{ev.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= TAB 3: KNOWN ISSUES & CONTAINMENT ================= */}
        {activeTab === 'debts' && (
          <div className="space-y-3.5">
            {scopedDebts.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-xs text-emerald-200">
                No known technical debts in this scope.
              </div>
            ) : (
              scopedDebts.map((td) => (
                <div
                  key={td.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-400">{td.id}</span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        SEVERITY_STYLES[td.severity]
                      }`}
                    >
                      {td.severity}
                    </span>
                  </div>

                  <h5 className="mt-1.5 text-sm font-bold text-white">{td.title}</h5>

                  <div className="mt-2.5 space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-400">What happens: </span>
                      <span className="text-slate-300">{td.problem}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-400">User/System Impact: </span>
                      <span className="text-slate-300">{td.impact}</span>
                    </div>

                    <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        How to Avoid Making It Worse
                      </div>
                      <p className="mt-1 leading-relaxed text-amber-100">{td.containmentRule}</p>
                    </div>

                    {isTechMode && td.suggestedFix && (
                      <div className="flex items-start gap-1.5 pt-1 text-[11px] text-slate-400">
                        <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        <span>
                          <strong className="text-slate-300">Refactoring Plan:</strong>{' '}
                          {td.suggestedFix}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= TAB 4: CONNECTIONS & COUPLING ================= */}
        {activeTab === 'coupling' && !activeStep && (
          <div className="space-y-6">
            {isTechMode && (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                  <div className="text-lg font-bold text-purple-300">{metrics.fanIn}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Used By</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                  <div className="text-lg font-bold text-cyan-300">{metrics.fanOut}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Uses</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                  <div className="text-lg font-bold text-slate-200">{metrics.instability}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Instability
                  </div>
                </div>
              </div>
            )}

            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <ArrowDownLeft className="h-3.5 w-3.5" />
                Features That Rely On This ({metrics.dependents.length})
              </h4>
              {metrics.dependents.length === 0 ? (
                <p className="text-xs text-slate-500">No other features depend on this directly.</p>
              ) : (
                <div className="space-y-2">
                  {metrics.dependents.map((dep, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigateToModule(dep.fromModuleId)}
                        className="text-xs font-bold text-indigo-300 hover:underline"
                      >
                        {dep.fromModuleName} →
                      </button>
                      <p className="mt-1 text-xs text-slate-300">{dep.purpose}</p>
                      {isTechMode && dep.consumedArtifacts.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {dep.consumedArtifacts.map((art) => (
                            <code
                              key={art}
                              className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-200"
                            >
                              {art}
                            </code>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Uses / Connects To ({module.dependencies.length})
              </h4>
              {module.dependencies.length === 0 ? (
                <p className="text-xs text-slate-500">Self-contained feature.</p>
              ) : (
                <div className="space-y-2">
                  {module.dependencies.map((dep, idx) => {
                    const targetMod = allModules.find((m) => m.id === dep.targetModuleId);
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigateToModule(dep.targetModuleId)}
                          className="text-xs font-bold text-cyan-300 hover:underline"
                        >
                          {targetMod?.name ?? dep.targetModuleId} →
                        </button>
                        <p className="mt-1 text-xs text-slate-300">{dep.purpose}</p>
                        {isTechMode && dep.consumedArtifacts && dep.consumedArtifacts.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {dep.consumedArtifacts.map((art) => (
                              <code
                                key={art}
                                className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200"
                              >
                                {art}
                              </code>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}