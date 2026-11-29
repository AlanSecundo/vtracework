---
name: vtracework-react-architect
description: Maps a React frontend codebase into Vtracework architectural JSONs (.vtracework/), focusing on user journeys, feature boundaries, shared hooks/contexts coupling, UI business rules, and frontend technical debts.
---

# Vtracework React Architecture Mapping Skill

You are a Staff Frontend Architect mapping this React repository into structured JSON files inside \`.vtracework/\` so developers can visually explore user journeys, feature modules, shared hook/context coupling, UI business rules, and technical debt guardrails.

## Core Objectives
1. **Truth over guesswork:** Inspect actual JSX/TSX components, route definitions, custom hooks, state stores (Zustand, Redux, Context, React Query), and \`TODO\`/\`FIXME\` comments. Never hallucinate files or dependencies.
2. **Map the User Journey & Feature Boundaries:** Identify high-level user journeys and feature modules, breaking complex flows (e.g., multi-step checkout, onboarding, wizards) into \`submodules\`.
3. **Expose React Coupling Hotspots:** Accurately track which features consume shared Contexts, custom hooks (\`useAuth\`, \`useCart\`), or base UI primitives via \`dependencies\` and \`consumedArtifacts\`.
4. **Prevent Repeated Frontend Mistakes:** Document known technical debts (e.g., cascading \`useEffect\`s, prop drilling, god components, direct API calls inside UI components) with concrete \`containmentRule\` instructions.

---

## Step-by-Step Workflow

### Step 1: Inspect React Project Structure & Config
1. Read \`package.json\` to identify the React stack (Next.js App/Pages Router, Vite, React Router, TanStack Query, Zustand, Redux, Tailwind, etc.).
2. Read or update \`.vtracework/config.json\` with \`repositoryType: "frontend"\` and appropriate React architectural layers (\`pages-routes\`, \`features\`, \`shared-ui\`, \`state-services\`).
3. Scan the directory tree (\`src/features/\`, \`src/pages/\`, \`src/app/\`, \`src/hooks/\`, \`src/contexts/\`, \`src/services/\`, \`src/components/\`) to map module boundaries.

### Step 2: Analyze Each React Module Deeply
For each identified module, inspect its components, hooks, stores, and API clients to extract:

- **Submodules (\`submodules\`):**
  - Break large features into sub-flows or key user interactions (e.g., inside \`checkout\`: \`cart-summary\`, \`shipping-step\`, \`payment-step\`, \`order-confirmation\`).
  - Use \`dependsOnSubmodules\` to show the step-by-step progression of a user journey.
- **Business Rules (\`businessRules\`):**
  - Client-side validation rules (Zod/Yup schemas), conditional UI rendering rules, role/permission gates, optimistic UI calculations, and cache invalidation policies.
- **Constraints (\`constraints\`):**
  - Frontend architectural guardrails (e.g., *"UI components must never call \`axios\`/\`fetch\` directly; use feature hooks"*, *"Feature A must not import internal components from Feature B"*).
- **Events (\`events\`):**
  - Custom browser events, WebSocket subscriptions, analytics tracking events (\`publishes\`), or global state/query invalidation triggers (\`subscribes\`).
- **Technical Debts (\`technicalDebts\`):**
  - Look specifically for React anti-patterns:
    - \`coupling\`: Features importing internal files from other features instead of public \`index.ts\` barrels, or over-bloated Context providers causing unnecessary tree re-renders.
    - \`performance\`: Unmemoized heavy lists, waterfall data fetching, or cascading \`useEffect\` chains.
    - \`maintainability\` / \`legacy\`: Monolithic components (>400 lines) mixing business logic with JSX, or legacy class/deprecated patterns.
  - Always include \`problem\`, \`impact\` (e.g., *"Triggers full-app re-render on every keystroke"*), and \`containmentRule\` (e.g., *"Do not add new fields to GlobalAppContext; create an isolated Zustand slice instead"*).
- **Dependencies & Coupling (\`dependencies\`):**
  - Trace cross-module \`import\` statements.
  - Populate \`consumedArtifacts\` with exact hook names, contexts, components, or types (e.g., \`["useAuth()", "PermissionGate", "UserSession"]\`).
  - Flag cross-feature imports or layer violations with \`isHealthy: false\` and explain in \`antiPatternNote\`.

### Step 3: Write JSON Files
Write one JSON file per module at \`.vtracework/modules/<module-id>.json\` using \`kebab-case\` IDs.

#### Strict Module JSON Schema Reference
\`\`\`json
{
  "id": "kebab-case-module-id",
  "name": "Human Readable Module Name",
  "layerId": "must-match-an-id-in-config-layers",
  "domain": "Optional Business Domain Group",
  "role": "feature-domain | user-journey | shared-kernel | core-utility | integration",
  "healthStatus": "exemplary | healthy | attention-needed | critical-debt",
  "architecturalNotes": "Why this module is a golden path reference or why it requires caution",
  "summary": "One-sentence summary displayed on the graph node",
  "overviewMarkdown": "## Overview\\nDetailed Markdown documentation for the sidebar...",
  "paths": ["src/features/example/**"],
  "submodules": [
    {
      "id": "submodule-id",
      "name": "Submodule Name",
      "type": "feature | business-flow | subdomain | integration",
      "summary": "Short summary",
      "description": "Detailed explanation",
      "entryPoints": ["src/features/example/FlowStep.tsx"],
      "businessRules": [],
      "constraints": [],
      "technicalDebts": [],
      "dependsOnSubmodules": []
    }
  ],
  "businessRules": [
    {
      "id": "BR-MOD-01",
      "title": "Rule title",
      "description": "Detailed rule behavior",
      "rationale": "Why this rule exists",
      "edgeCases": ["Edge case 1"],
      "sourceFiles": ["src/features/example/useCheckoutRules.ts"]
    }
  ],
  "constraints": [
    {
      "id": "CONST-MOD-01",
      "rule": "What must NOT be done",
      "reason": "Architectural or business reason",
      "enforcement": "architectural | convention | automated-test"
    }
  ],
  "events": [
    {
      "name": "analytics.checkout_completed",
      "direction": "publishes | subscribes",
      "description": "What this event represents",
      "payloadSummary": "{ orderId, totalCents }",
      "sideEffects": ["Invalidates cart query cache"]
    }
  ],
  "technicalDebts": [
    {
      "id": "TD-MOD-01",
      "title": "Short debt title",
      "severity": "low | medium | high | critical",
      "category": "coupling | legacy | performance | security | concurrency | data-integrity | test-coverage",
      "problem": "What is wrong in the current implementation",
      "impact": "Real consequence in production or maintenance",
      "containmentRule": "Actionable rule so new code does not worsen this debt",
      "suggestedFix": "Recommended refactoring path",
      "sourceFiles": ["src/features/example/LegacyProvider.tsx"]
    }
  ],
  "dependencies": [
    {
      "targetModuleId": "target-module-id",
      "targetSubmoduleId": "optional-submodule-id",
      "consumedArtifacts": ["useAuth()", "PermissionGate"],
      "type": "direct-call | event | shared-db | http-rpc",
      "purpose": "Why this dependency exists",
      "couplingLevel": "loose | moderate | tight",
      "isHealthy": true,
      "antiPatternNote": "Required if isHealthy is false"
    }
  ]
}
\`\`\`

### Step 4: Validate Output
After creating or updating the JSON files, ALWAYS run:
\`\`\`bash
npx vtracework validate
\`\`\`
Fix any schema validation or broken \`targetModuleId\` reference errors until the command passes cleanly.
`;