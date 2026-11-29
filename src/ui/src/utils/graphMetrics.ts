import type { ModuleDefinition } from '../../../schema/index.js';

export interface DependentReference {
  fromModuleId: string;
  fromModuleName: string;
  purpose: string;
  type: string;
  couplingLevel: 'loose' | 'moderate' | 'tight';
  consumedArtifacts: string[];
  isHealthy: boolean;
  antiPatternNote?: string;
}

export interface ModuleMetrics {
  moduleId: string;
  fanIn: number;
  fanOut: number;
  instability: number;
  dependents: DependentReference[];
  inCycle: boolean;
}

export function computeGraphMetrics(modules: ModuleDefinition[]): Map<string, ModuleMetrics> {
  const metricsMap = new Map<string, ModuleMetrics>();

  // 1. Initialize metrics entry for every module
  for (const mod of modules) {
    metricsMap.set(mod.id, {
      moduleId: mod.id,
      fanIn: 0,
      fanOut: mod.dependencies.length,
      instability: 0,
      dependents: [],
      inCycle: false,
    });
  }

  // 2. Populate Fan-In and reverse "Used By" references
  for (const source of modules) {
    for (const dep of source.dependencies) {
      const targetMetrics = metricsMap.get(dep.targetModuleId);
      if (targetMetrics) {
        targetMetrics.fanIn += 1;
        targetMetrics.dependents.push({
          fromModuleId: source.id,
          fromModuleName: source.name,
          purpose: dep.purpose,
          type: dep.type,
          couplingLevel: dep.couplingLevel,
          consumedArtifacts: dep.consumedArtifacts ?? [],
          isHealthy: dep.isHealthy,
          antiPatternNote: dep.antiPatternNote,
        });
      }
    }
  }

  // 3. Calculate Robert C. Martin Instability Index: Ce / (Ca + Ce)
  for (const m of metricsMap.values()) {
    const total = m.fanIn + m.fanOut;
    m.instability = total === 0 ? 0 : Number((m.fanOut / total).toFixed(2));
  }

  // 4. Detect circular dependencies using Depth-First Search (DFS)
  const visited = new Set<string>();
  const recStack = new Set<string>();
  const cycleNodes = new Set<string>();

  function dfs(nodeId: string, path: string[]) {
    visited.add(nodeId);
    recStack.add(nodeId);

    const mod = modules.find((m) => m.id === nodeId);
    for (const dep of mod?.dependencies ?? []) {
      if (!visited.has(dep.targetModuleId)) {
        dfs(dep.targetModuleId, [...path, dep.targetModuleId]);
      } else if (recStack.has(dep.targetModuleId)) {
        const cycleStart = path.indexOf(dep.targetModuleId);
        if (cycleStart !== -1) {
          path.slice(cycleStart).forEach((id) => cycleNodes.add(id));
        }
      }
    }

    recStack.delete(nodeId);
  }

  for (const mod of modules) {
    if (!visited.has(mod.id)) {
      dfs(mod.id, [mod.id]);
    }
  }

  for (const id of cycleNodes) {
    const m = metricsMap.get(id);
    if (m) m.inCycle = true;
  }

  return metricsMap;
}

export interface BlastRadius {
  directDependents: Set<string>;
  transitiveDependents: Set<string>;
  directDependencies: Set<string>;
}

// Calculates ripple effect when a module is selected on the canvas
export function getBlastRadius(
  selectedId: string,
  modules: ModuleDefinition[],
  metricsMap: Map<string, ModuleMetrics>
): BlastRadius {
  const directDependents = new Set<string>();
  const transitiveDependents = new Set<string>();
  const directDependencies = new Set<string>();

  const selectedMod = modules.find((m) => m.id === selectedId);
  for (const dep of selectedMod?.dependencies ?? []) {
    directDependencies.add(dep.targetModuleId);
  }

  const incoming = metricsMap.get(selectedId)?.dependents ?? [];
  for (const d of incoming) {
    directDependents.add(d.fromModuleId);
  }

  for (const directId of directDependents) {
    const secondLevel = metricsMap.get(directId)?.dependents ?? [];
    for (const t of secondLevel) {
      if (t.fromModuleId !== selectedId && !directDependents.has(t.fromModuleId)) {
        transitiveDependents.add(t.fromModuleId);
      }
    }
  }

  return {
    directDependents,
    transitiveDependents,
    directDependencies,
  };
}