import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ModuleSchema,
  ProjectConfigSchema,
  type ModuleDefinition,
  type ProjectConfig,
} from '../schema/index.js';

export interface ValidationIssue {
  file: string;
  errors: string[];
}

export interface LoadedArchitecture {
  config: ProjectConfig;
  modules: ModuleDefinition[];
  issues: ValidationIssue[];
  loadedAt: string;
}

export async function loadArchitecture(rootDir: string): Promise<LoadedArchitecture> {
  const cfDir = path.join(rootDir, '.vtracework');
  const modulesDir = path.join(cfDir, 'modules');
  const issues: ValidationIssue[] = [];

  // 1. Default fallback configuration
  let config: ProjectConfig = ProjectConfigSchema.parse({
    projectName: path.basename(rootDir),
    description: 'Architecture mapped via Vtracework',
  });

  // 2. Read and validate .vtracework/config.json
  try {
    const rawConfig = await fs.readFile(path.join(cfDir, 'config.json'), 'utf-8');
    const parsed = ProjectConfigSchema.safeParse(JSON.parse(rawConfig));

    if (parsed.success) {
      config = parsed.data;
    } else {
      issues.push({
        file: '.vtracework/config.json',
        errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    }
  } catch (err) {
    const isNotFound = (err as NodeJS.ErrnoException).code === 'ENOENT';
    issues.push({
      file: '.vtracework/config.json',
      errors: [
        isNotFound
          ? 'File not found. Run `npx vtracework init` to initialize.'
          : `Failed to parse JSON: ${(err as Error).message}`,
      ],
    });
  }

  // 3. Read and validate each module in .vtracework/modules/*.json
  const modules: ModuleDefinition[] = [];
  try {
    const entries = await fs.readdir(modulesDir);
    const jsonFiles = entries.filter((f) => f.endsWith('.json'));

    for (const file of jsonFiles) {
      const fullPath = path.join(modulesDir, file);
      try {
        const raw = await fs.readFile(fullPath, 'utf-8');
        const parsed = ModuleSchema.safeParse(JSON.parse(raw));

        if (parsed.success) {
          modules.push(parsed.data);
        } else {
          issues.push({
            file: `.vtracework/modules/${file}`,
            errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
          });
        }
      } catch (err) {
        issues.push({
          file: `.vtracework/modules/${file}`,
          errors: [`Malformed JSON: ${(err as Error).message}`],
        });
      }
    }
  } catch {
    // Modules folder does not exist yet; proceed with empty list
  }

  // 4. Referential integrity checks
  const validModuleIds = new Set(modules.map((m) => m.id));
  const validLayerIds = new Set(config.layers.map((l) => l.id));

  for (const mod of modules) {
    const modErrors: string[] = [];

    if (!validLayerIds.has(mod.layerId)) {
      modErrors.push(`layerId "${mod.layerId}" does not exist in config.json -> layers.`);
    }

    for (const dep of mod.dependencies) {
      if (!validModuleIds.has(dep.targetModuleId)) {
        modErrors.push(
          `Dependency points to targetModuleId "${dep.targetModuleId}", which was not found in .vtracework/modules/.`
        );
      }
    }

    for (const targetNavId of mod.navigatesTo) {
      if (!validModuleIds.has(targetNavId)) {
        modErrors.push(
          `navigatesTo points to "${targetNavId}", which was not found in .vtracework/modules/.`
        );
      }
    }

    if (modErrors.length > 0) {
      issues.push({
        file: `.vtracework/modules/${mod.id}.json`,
        errors: modErrors,
      });
    }
  }

  return {
    config,
    modules,
    issues,
    loadedAt: new Date().toISOString(),
  };
}