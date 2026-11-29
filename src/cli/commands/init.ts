import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runInit(rootDir: string) {
  const cfDir = path.join(rootDir, '.vtracework');
  const modulesDir = path.join(cfDir, 'modules');
  await fs.mkdir(modulesDir, { recursive: true });

  const configPath = path.join(cfDir, 'config.json');
  const defaultConfig = {
    projectName: path.basename(rootDir),
    description: 'Interactive user journeys, product flows, coupling & technical debt governance.',
    repositoryType: 'frontend',
    couplingThresholds: { highFanIn: 4, highFanOut: 5 },
    layers: [
      { id: 'pages-routes', name: 'Pages & Routes (User Journey)', order: 1 },
      { id: 'features', name: 'Features & Flows', order: 2 },
      { id: 'shared-ui', name: 'Shared UI & Design System', order: 3 },
      { id: 'state-services', name: 'Hooks, State & API Services', order: 4 },
    ],
  };
  await fs.writeFile(configPath, JSON.stringify(defaultConfig, null, 2));

  // Sample 1: Auth & Session (Golden Path)
  const authModule = {
    id: 'auth-session',
    name: 'Auth & Session Provider',
    layerId: 'state-services',
    domain: 'Core Platform',
    role: 'shared-kernel',
    healthStatus: 'exemplary',
    architecturalNotes:
      'Golden Path Reference: Clean separation between AuthContext state, silent token refresh, and declarative <PermissionGate />.',
    entryPoint: 'Login Screen (/login) & Global Route Guard',
    summary: 'Manages user login, silent session renewal, and role-based access control across screens.',
    overviewMarkdown:
      '## Overview\nProvides global session state and route protection.\n\n### Usage Rules\n- Read user state via `useAuth()`.\n- Wrap restricted UI actions with `<PermissionGate permission="..." />`.',
    paths: ['src/features/auth/**', 'src/contexts/AuthContext.tsx'],
    navigatesTo: ['checkout-journey'],
    flows: [
      {
        id: 'login-session-flow',
        name: 'Login & Session Check Flow',
        steps: [
          {
            id: 'auth-1-entry',
            stage: 'entry-point',
            title: 'User Opens Protected Route',
            userDescription: 'User navigates to any authenticated screen in the app.',
            technicalDetail: 'Renders <ProtectedRoute /> wrapper checking AuthContext.',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [{ targetStepId: 'auth-2-check', type: 'default' }],
          },
          {
            id: 'auth-2-check',
            stage: 'branch',
            title: 'Checks Active Session',
            userDescription: 'System verifies whether the user has a valid session token.',
            technicalDetail: 'Checks isAuthenticated && !isTokenExpired(session).',
            businessRuleIds: ['BR-AUTH-01'],
            technicalDebtIds: [],
            transitions: [
              { targetStepId: 'auth-3-allowed', condition: 'Valid Session', type: 'conditional' },
              { targetStepId: 'auth-3-redirect', condition: 'Expired / Guest', type: 'error' },
            ],
          },
          {
            id: 'auth-3-allowed',
            stage: 'outcome',
            title: 'Grants Screen Access',
            userDescription: 'User enters the requested feature with their role permissions loaded.',
            technicalDetail: 'Renders child route and exposes permissions via useAuth().',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [],
          },
          {
            id: 'auth-3-redirect',
            stage: 'outcome',
            title: 'Redirects to Login',
            userDescription: 'User is sent to /login while preserving the intended destination URL.',
            technicalDetail: 'navigate(`/login?returnTo=${encodeURIComponent(pathname)}`)',
            businessRuleIds: ['BR-AUTH-01'],
            technicalDebtIds: [],
            transitions: [],
          },
        ],
      },
    ],
    journeySteps: [],
    submodules: [],
    businessRules: [
      {
        id: 'BR-AUTH-01',
        title: 'Preserve Return URL on Session Expiry',
        description: 'Redirecting unauthenticated users to /login must keep returnTo so they resume their journey after login.',
      },
    ],
    constraints: [
      {
        id: 'CONST-AUTH-01',
        rule: 'Must NEVER import feature domains (e.g., checkout, dashboard)',
        reason: 'Auth is a foundational Shared Kernel; outward imports create circular dependencies.',
        enforcement: 'architectural',
      },
    ],
    events: [
      {
        name: 'auth:session-expired',
        direction: 'publishes',
        description: 'Dispatched when token refresh fails so feature caches can reset.',
      },
    ],
    technicalDebts: [],
    dependencies: [],
  };

  // Sample 2: Checkout Journey with Branching Flow & Containment Rule
  const checkoutModule = {
    id: 'checkout-journey',
    name: 'Checkout User Journey',
    layerId: 'features',
    domain: 'Commerce',
    role: 'user-journey',
    healthStatus: 'attention-needed',
    architecturalNotes:
      'Read TD-CHK-01 containment rule before adding new fields to CheckoutWizardContext.',
    entryPoint: 'Header Cart Drawer > Proceed to Checkout (/checkout)',
    summary: 'Guides buyers through cart review, shipping calculation, and payment submission.',
    overviewMarkdown:
      '## User Journey Overview\nMulti-step checkout flow with validation and payment confirmation.',
    paths: ['src/features/checkout/**'],
    navigatesTo: [],
    flows: [
      {
        id: 'checkout-submit-flow',
        name: 'Cart Review & Payment Flow',
        steps: [
          {
            id: 'chk-1-entry',
            stage: 'entry-point',
            title: 'Opens Checkout Screen',
            userDescription: 'Buyer lands on the checkout page with their active cart items.',
            technicalDetail: 'Mounts <CheckoutPage /> and hydrates cart items from query cache.',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [{ targetStepId: 'chk-2-trigger', type: 'default' }],
          },
          {
            id: 'chk-2-trigger',
            stage: 'user-trigger',
            title: 'Clicks "Complete Purchase"',
            userDescription: 'Buyer confirms shipping address and submits payment.',
            technicalDetail: 'onSubmit handler in <PaymentStep /> invokes submitOrderMutation.',
            businessRuleIds: ['BR-CHK-01'],
            technicalDebtIds: ['TD-CHK-01'],
            transitions: [{ targetStepId: 'chk-3-branch', type: 'default' }],
          },
          {
            id: 'chk-3-branch',
            stage: 'branch',
            title: 'Processes Payment Response',
            userDescription: 'System evaluates whether payment authorization succeeded or failed.',
            technicalDetail: 'POST /api/orders response handler.',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [
              { targetStepId: 'chk-4-success', condition: 'Payment Approved', type: 'conditional' },
              { targetStepId: 'chk-4-error', condition: 'Card Declined / Error', type: 'error' },
            ],
          },
          {
            id: 'chk-4-success',
            stage: 'outcome',
            title: 'Shows Order Confirmation',
            userDescription: 'Displays order receipt number and clears the shopping cart.',
            technicalDetail: 'Invalidates cart query and redirects to /checkout/success/:orderId.',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [],
          },
          {
            id: 'chk-4-error',
            stage: 'outcome',
            title: 'Displays Inline Payment Error',
            userDescription: 'Keeps buyer on payment step with clear retry instructions.',
            technicalDetail: 'Sets form error banner without losing entered address state.',
            businessRuleIds: [],
            technicalDebtIds: [],
            transitions: [],
          },
        ],
      },
    ],
    journeySteps: [],
    submodules: [],
    businessRules: [
      {
        id: 'BR-CHK-01',
        title: 'Prevent Step Skipping',
        description: 'Buyer cannot submit payment unless a valid shipping address is selected.',
      },
    ],
    constraints: [
      {
        id: 'CONST-CHK-01',
        rule: 'Do not read auth tokens from localStorage inside checkout services',
        reason: 'Always rely on the shared auth interceptor.',
        enforcement: 'convention',
      },
    ],
    events: [
      {
        name: 'analytics:purchase_completed',
        direction: 'publishes',
        description: 'Fired on order confirmation screen mount.',
      },
    ],
    technicalDebts: [
      {
        id: 'TD-CHK-01',
        title: 'Monolithic CheckoutWizardContext Causing Full Tree Re-renders',
        severity: 'high',
        category: 'performance',
        problem: 'All form inputs and shipping totals share a single Context without selectors.',
        impact: 'Every keystroke re-renders the entire summary and payment widget.',
        containmentRule: 'Keep new local form fields inside React Hook Form; do NOT add keys to CheckoutWizardContext.',
        suggestedFix: 'Migrate wizard state to Zustand with atomic selectors.',
      },
    ],
    dependencies: [
      {
        targetModuleId: 'auth-session',
        consumedArtifacts: ['useAuth()', 'PermissionGate'],
        type: 'direct-call',
        purpose: 'Requires authenticated buyer session.',
        couplingLevel: 'loose',
        isHealthy: true,
      },
    ],
  };

  await fs.writeFile(path.join(modulesDir, 'auth-session.json'), JSON.stringify(authModule, null, 2));
  await fs.writeFile(path.join(modulesDir, 'checkout-journey.json'), JSON.stringify(checkoutModule, null, 2));

  const skillsSource = path.resolve(__dirname, '../../skills');
  const cursorRulesDir = path.join(rootDir, '.cursor', 'rules');
  await fs.mkdir(cursorRulesDir, { recursive: true });

  await fs.copyFile(
    path.join(skillsSource, 'vtracework.mdc'),
    path.join(cursorRulesDir, 'vtracework.mdc')
  );
  await fs.copyFile(path.join(skillsSource, 'SKILL.md'), path.join(cfDir, 'SKILL.md'));

  console.log(pc.green('\n✔ Vtracework initialized successfully!\n'));
  console.log(`  • Created ${pc.cyan('.vtracework/config.json')} and 2 sample modules`);
  console.log(
    `  • Installed AI skills at ${pc.cyan('.cursor/rules/vtracework.mdc')} and ${pc.cyan('.vtracework/SKILL.md')}`
  );
  console.log(`\nNext steps:`);
  console.log(
    `  1. Ask your AI assistant: ${pc.yellow('"Use the Vtracework skill to map this React project"')}`
  );
  console.log(`  2. Launch the visual explorer: ${pc.cyan('npx vtracework dev')}\n`);
}