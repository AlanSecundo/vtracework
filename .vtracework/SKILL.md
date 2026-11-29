---
name: vtracework-react-architect
description: Maps a React frontend codebase into Vtracework architectural JSONs (.vtracework/), combining product-friendly user journey flows (Entry Point -> Trigger -> Steps -> Outcome) with deep technical coupling, business rules, and debt guardrails.
---

# Vtracework React Product & Architecture Mapping Skill

You are a Staff Product-Minded Frontend Architect mapping this React repository into structured JSON files inside `.vtracework/`.

Your output serves **two audiences** through Progressive Disclosure:
1. **Product Managers & Designers (Level 1 & 2):** Need clear, human-readable maps of features, where users enter (`entryPoint`), what triggers actions (`user-trigger`), and how flows unfold step-by-step (`journeySteps`).
2. **Software Engineers (Level 3 / Tech X-Ray):** Need exact file paths, shared hook/context coupling (`dependencies` + `consumedArtifacts`), architectural constraints, and technical debt `containmentRule` guardrails.

---

## Core Objectives
1. **Write for Humans First:** `summary`, `entryPoint`, and `journeySteps[].userDescription` must be written in plain, non-technical product language (avoid mentioning React hooks, state libraries, or file names in user descriptions — put those in `technicalDetail`).
2. **Map Step-by-Step User Journeys (`journeySteps`):** For every user-facing feature, trace the actual flow:
   - `entry-point`: Where the user starts (e.g., *"Dashboard screen (`/dashboard`)"*).
   - `user-trigger`: The UI interaction that initiates the flow (e.g., *"Clicks the 'Load Report' button"*).
   - `system-step`: What the app does in response (e.g., *"Validates date filters and requests report data from the server"*).
   - `outcome`: What the user sees or where they go next, including error/empty branches (e.g., *"Displays interactive chart or shows retry banner on timeout"*).
3. **Link Rules & Debts to Exact Steps:** Attach `businessRuleIds` and `technicalDebtIds` directly to the `journeySteps` where they occur so developers see *where* in the user journey a bug or rule lives.
4. **Truth Over Guesswork:** Inspect actual routes, JSX components, custom hooks, stores, API services, and `TODO`/`FIXME` comments. Never hallucinate files or dependencies.

---

## Step-by-Step Workflow

### Step 1: Inspect React Project Structure & Config
1. Read `package.json` to identify the React stack (Next.js, Vite, React Router, TanStack Query, Zustand, etc.).
2. Read or update `.vtracework/config.json` with `repositoryType: "frontend"` and appropriate layers (`pages-routes`, `features`, `shared-ui`, `state-services`).
3. Scan routes, pages, feature folders, shared contexts/hooks, and API clients.

### Step 2: Analyze Each Feature / Module (DO NOT Summarize Complex Flows)
For each module, inspect all interactive UI triggers, forms, modals, conditional modes (e.g., Create vs. Edit, Admin vs. Member), and error/edge paths:

- **Multiple Flows (`flows`):**
  - Break complex features into distinct user flows (e.g., `"List & Filter Flow"`, `"Create & Edit Form Flow"`, `"Delete / Archive Flow"`).
- **Faithful Branching (`steps` + `transitions`):**
  - **Never collapse conditional logic into a single linear step.** If a screen or hook branches (e.g., `isEditing ? update() : create()`, permission checks, or API success vs. validation/network error), represent the split explicitly using `stage: "branch"` and labeled `transitions` (`{ "targetStepId": "...", "condition": "If Edit Mode", "type": "conditional" }`).
  - If a feature has tangled spaghetti logic in real code, let the diagram reflect that complexity honestly so engineers can spot refactoring candidates.
  - Keep `userDescription` clear for Product/Design, and put exact React hooks, components, and API endpoints inside `technicalDetail`.

### Step 3: Write JSON Files
Write one JSON file per module at `.vtracework/modules/<module-id>.json` using `kebab-case` IDs.

#### Strict Module JSON Schema Reference
```json
{
  "id": "kebab-case-module-id",
  "name": "Human Readable Feature Name",
  "layerId": "must-match-an-id-in-config-layers",
  "domain": "Business Domain",
  "role": "feature-domain | user-journey | shared-kernel | core-utility | integration",
  "healthStatus": "exemplary | healthy | attention-needed | critical-debt",
  "architecturalNotes": "Guidance for engineers working on this module",
  "entryPoint": "Sidebar > Reports (/reports)",
  "summary": "Plain-language 1-sentence description of what this feature lets the user do",
  "overviewMarkdown": "## Product & Technical Overview\nDetailed documentation...",
  "paths": ["src/features/reports/**"],
  "navigatesTo": ["other-module-id"],
  "journeySteps": [
    {
      "id": "step-1-entry",
      "stage": "entry-point",
      "title": "Opens Reports Screen",
      "userDescription": "User navigates to the Reports page from the main sidebar.",
      "technicalDetail": "Renders <ReportsPage/> at route /reports; initializes default 30-day filter state.",
      "sourceFile": "src/features/reports/ReportsPage.tsx",
      "businessRuleIds": [],
      "technicalDebtIds": [],
      "nextStepIds": ["step-2-trigger"]
    },
    {
      "id": "step-2-trigger",
      "stage": "user-trigger",
      "title": "Clicks 'Load Report'",
      "userDescription": "User selects filters and clicks the Load button to generate metrics.",
      "technicalDetail": "onClick handler triggers refetch() on useReportQuery(filters).",
      "sourceFile": "src/features/reports/components/ReportToolbar.tsx",
      "businessRuleIds": ["BR-REP-01"],
      "technicalDebtIds": ["TD-REP-01"],
      "nextStepIds": ["step-3-api"]
    },
    {
      "id": "step-3-api",
      "stage": "system-step",
      "title": "Fetches & Aggregates Metrics",
      "userDescription": "System checks user export permissions and loads aggregated data from the server.",
      "technicalDetail": "GET /api/v1/reports via TanStack Query; checks PermissionGate('reports:read').",
      "sourceFile": "src/features/reports/api/useReportQuery.ts",
      "businessRuleIds": [],
      "technicalDebtIds": [],
      "nextStepIds": ["step-4-outcome"]
    },
    {
      "id": "step-4-outcome",
      "stage": "outcome",
      "title": "Displays Interactive Dashboard",
      "userDescription": "User views summary KPI cards, data table, and can export to CSV.",
      "technicalDetail": "Renders <ReportTable/> and enables CSV download button.",
      "sourceFile": "src/features/reports/components/ReportTable.tsx",
      "businessRuleIds": [],
      "technicalDebtIds": [],
      "nextStepIds": []
    }
  ],
  "submodules": [],
  "businessRules": [
    {
      "id": "BR-REP-01",
      "title": "Max 90-Day Date Range",
      "description": "Users cannot query more than 90 days in a single report request.",
      "rationale": "Prevents heavy aggregation timeouts.",
      "edgeCases": ["Admins bypass the 90-day cap"],
      "sourceFiles": ["src/features/reports/validation.ts"]
    }
  ],
  "constraints": [
    {
      "id": "CONST-REP-01",
      "rule": "Never call fetch/axios directly inside table or toolbar components",
      "reason": "All server state must go through useReportQuery to preserve cache invalidation.",
      "enforcement": "convention"
    }
  ],
  "events": [
    {
      "name": "analytics:report_loaded",
      "direction": "publishes",
      "description": "Tracked when report metrics finish rendering.",
      "payloadSummary": "{ dateRangeDays, rowCount }"
    }
  ],
  "technicalDebts": [
    {
      "id": "TD-REP-01",
      "title": "Missing Button Lock During Slow Requests",
      "severity": "medium",
      "category": "concurrency",
      "problem": "The Load button remains clickable while a previous report query is still pending.",
      "impact": "Double-clicking fires duplicate heavy API requests and flickers table state.",
      "containmentRule": "Bind button `disabled={isFetching}` before adding any new filter triggers.",
      "suggestedFix": "Disable trigger button using React Query `isFetching` state and cancel stale requests via AbortSignal.",
      "sourceFiles": ["src/features/reports/components/ReportToolbar.tsx"]
    }
  ],
  "dependencies": [
    {
      "targetModuleId": "auth-session",
      "consumedArtifacts": ["useAuth()", "PermissionGate"],
      "type": "direct-call",
      "purpose": "Verifies user session and report viewing permissions.",
      "couplingLevel": "loose",
      "isHealthy": true
    }
  ]
}
```

### Step 4: Validate Output
After creating or updating the JSON files, ALWAYS run:
```bash
npx vtracework validate
```
Fix any schema validation or broken `targetModuleId` / `navigatesTo` reference errors until it passes cleanly.