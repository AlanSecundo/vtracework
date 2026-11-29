import { z } from 'zod';

// ==========================================
// 1. Global Project Configuration
// ==========================================
export const LayerSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number().int(),
  description: z.string().optional(),
});

export const ProjectConfigSchema = z.object({
  $schema: z.string().optional(),
  projectName: z.string(),
  description: z.string(),
  repositoryType: z
    .enum(['monolith', 'modular-monolith', 'microservices', 'frontend', 'library'])
    .default('frontend'),
  couplingThresholds: z
    .object({
      highFanIn: z.number().int().default(4),
      highFanOut: z.number().int().default(5),
    })
    .default({ highFanIn: 4, highFanOut: 5 }),
  layers: z
    .array(LayerSchema)
    .default([
      { id: 'pages-routes', name: 'Pages & Routes (User Journey)', order: 1 },
      { id: 'features', name: 'Features & Flows', order: 2 },
      { id: 'shared-ui', name: 'Shared UI & Design System', order: 3 },
      { id: 'state-services', name: 'Hooks, State & API Services', order: 4 },
    ]),
});

// ==========================================
// 2. Documentation & Internal Governance
// ==========================================
export const BusinessRuleSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  rationale: z.string().optional(),
  edgeCases: z.array(z.string()).optional(),
  sourceFiles: z.array(z.string()).optional(),
});

export const ConstraintSchema = z.object({
  id: z.string(),
  rule: z.string(),
  reason: z.string(),
  enforcement: z.enum(['architectural', 'convention', 'automated-test']).default('convention'),
});

export const ModuleEventSchema = z.object({
  name: z.string(),
  direction: z.enum(['publishes', 'subscribes']),
  description: z.string(),
  payloadSummary: z.string().optional(),
  sideEffects: z.array(z.string()).optional(),
});

export const TechnicalDebtSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  category: z.enum([
    'coupling',
    'legacy',
    'performance',
    'security',
    'concurrency',
    'data-integrity',
    'test-coverage',
  ]),
  problem: z.string(),
  impact: z.string(),
  containmentRule: z.string(),
  suggestedFix: z.string().optional(),
  sourceFiles: z.array(z.string()).optional(),
});

// ==========================================
// 3. Step-by-Step User Journey & Branching Flows (Level 2)
// ==========================================
export const StepTransitionSchema = z.object({
  targetStepId: z.string(),
  condition: z.string().optional(), // e.g., "If mode === 'create'", "On 409 Conflict", "Admin only"
  type: z.enum(['default', 'conditional', 'error', 'fallback']).default('default'),
});

export const JourneyStepSchema = z.object({
  id: z.string(),
  stage: z.enum([
    'entry-point',  // Where the user lands or starts (Screen, Modal, Route)
    'user-trigger', // User action (Clicks Save, Toggles filter, Submits form)
    'system-step',  // Logic, validation, state mutation, or API call
    'branch',       // Explicit decision/conditional split (Create vs Edit, Role check)
    'outcome',      // Visual result, redirect, toast, or error state
  ]),
  title: z.string(),
  userDescription: z.string(),
  technicalDetail: z.string().optional(),
  sourceFile: z.string().optional(),
  businessRuleIds: z.array(z.string()).default([]),
  technicalDebtIds: z.array(z.string()).default([]),
  transitions: z.array(StepTransitionSchema).default([]),
  // Kept for backward compatibility if an AI outputs flat nextStepIds
  nextStepIds: z.array(z.string()).default([]),
});

export const FeatureFlowSchema = z.object({
  id: z.string(),
  name: z.string(), // e.g., "Create & Edit User Flow", "List & Filter Flow"
  description: z.string().optional(),
  steps: z.array(JourneyStepSchema).default([]),
});

// ==========================================
// 4. Submodules (Optional Sub-domains / Sub-features)
// ==========================================
export const SubmoduleSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['feature', 'business-flow', 'subdomain', 'integration']),
  summary: z.string(),
  description: z.string(),
  entryPoints: z.array(z.string()).optional(),
  businessRules: z.array(BusinessRuleSchema).default([]),
  constraints: z.array(ConstraintSchema).default([]),
  technicalDebts: z.array(TechnicalDebtSchema).default([]),
  dependsOnSubmodules: z.array(z.string()).default([]),
});

// ==========================================
// 5. Dependencies & Module Coupling
// ==========================================
export const DependencySchema = z.object({
  targetModuleId: z.string(),
  targetSubmoduleId: z.string().optional(),
  consumedArtifacts: z.array(z.string()).optional(),
  type: z.enum(['direct-call', 'event', 'shared-db', 'http-rpc']),
  purpose: z.string(),
  couplingLevel: z.enum(['loose', 'moderate', 'tight']).default('moderate'),
  isHealthy: z.boolean().default(true),
  antiPatternNote: z.string().optional(),
});

// ==========================================
// 6. Primary Module / Feature Definition
// ==========================================
export const ModuleSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'IDs must use kebab-case (e.g., user-auth)'),
  name: z.string(),
  layerId: z.string(),
  domain: z.string().optional(),
  role: z
    .enum(['feature-domain', 'user-journey', 'shared-kernel', 'core-utility', 'integration'])
    .default('feature-domain'),
  healthStatus: z.enum(['exemplary', 'healthy', 'attention-needed', 'critical-debt']),
  architecturalNotes: z.string().optional(),

  // Product-first summary & navigation
  entryPoint: z.string().optional(), // e.g., "Sidebar > Reports (/reports)"
  summary: z.string(),
  overviewMarkdown: z.string(),
  paths: z.array(z.string()),
  navigatesTo: z.array(z.string()).default([]), // Product-level user navigation to other modules

// Level 2 Flows (Supports multiple flows per module + backward-compatible journeySteps)
  flows: z.array(FeatureFlowSchema).default([]),
  journeySteps: z.array(JourneyStepSchema).default([]),

  submodules: z.array(SubmoduleSchema).default([]),
  businessRules: z.array(BusinessRuleSchema).default([]),
  constraints: z.array(ConstraintSchema).default([]),
  events: z.array(ModuleEventSchema).default([]),
  technicalDebts: z.array(TechnicalDebtSchema).default([]),
  dependencies: z.array(DependencySchema).default([]),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;
export type ModuleDefinition = z.infer<typeof ModuleSchema>;
export type FeatureFlow = z.infer<typeof FeatureFlowSchema>;
export type JourneyStep = z.infer<typeof JourneyStepSchema>;
export type SubmoduleDefinition = z.infer<typeof SubmoduleSchema>;
export type DependencyDefinition = z.infer<typeof DependencySchema>;
export type TechnicalDebt = z.infer<typeof TechnicalDebtSchema>;
export type BusinessRule = z.infer<typeof BusinessRuleSchema>;
export type Constraint = z.infer<typeof ConstraintSchema>;