// Seed data used when the real backend (/api/v1/*) is unreachable, so the
// dashboard still demonstrates every feature -- paginated/virtualized task
// grid, live-streaming orchestration log, Execution Vault audit trail, and
// HITL approval checkpoints -- without a live API behind it. Demo jobs are
// always prefixed "demo-" so they're never confused with real backend-issued
// ids. There is no real Postgres/Prisma layer behind this: it's presentation
// data only, because nothing deployed on the live site can reach a database
// until a real backend host exists.

export type Workflow = { id: string; name: string; description: string };

export const DEMO_WORKFLOWS: Workflow[] = [
  {
    id: 'wf-lead-enrichment',
    name: 'Q3 Enterprise Lead Enrichment & Scoring',
    description: 'Enriches inbound pipeline against firmographic data and scores fit against the ICP.',
  },
  {
    id: 'wf-incident-triage',
    name: 'Automated P1 Incident Triage & Slack Alerting',
    description: 'Classifies PagerDuty incidents, suppresses noise, and posts to the on-call channel.',
  },
  {
    id: 'wf-pricing-monitor',
    name: 'Competitor Pricing Delta Monitor',
    description: 'Scrapes tracked competitor pricing pages and flags material deltas to the pricing team.',
  },
];

export type TaskRow = {
  id: string;
  status: 'COMPLETED' | 'RUNNING' | 'FAILED' | 'PENDING' | 'PENDING_APPROVAL';
  created_at: string;
  workflow_id: string;
};

export type ToolCall = {
  tool_name: string;
  request: Record<string, unknown>;
  response: Record<string, unknown> | null;
  latency_ms: number;
  status: 'SUCCESS' | 'ERROR' | 'AWAITING_APPROVAL';
  dangerous?: boolean;
};

export type ExecutionLogEntry = {
  id: string;
  job_id: string;
  workflow_id: string;
  node: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  message: string;
  reasoning: string;
  tool_call: ToolCall | null;
  tokens_prompt: number;
  tokens_completion: number;
  latency_ms: number;
  created_at: string;
};

// --- Tool call payload templates, one representative per workflow, plus a
// "dangerous" one that requires HITL sign-off before it's allowed to run. ---

function crmEnrichCall(company: string, domain: string, employees: number, revenue: number): ToolCall {
  return {
    tool_name: 'clearbit_enrich_company',
    request: { domain },
    response: {
      name: company,
      domain,
      category: { industry: 'Financial Services', sector: 'Finance' },
      metrics: { employees, annualRevenue: revenue, raised: Math.round(revenue * 0.25) },
      geo: { city: 'Austin', state: 'TX', country: 'US' },
      icp_fit_score: Math.round(60 + Math.random() * 39),
    },
    latency_ms: 210 + Math.round(Math.random() * 400),
    status: 'SUCCESS',
  };
}

function slackPostCall(channel: string, text: string): ToolCall {
  return {
    tool_name: 'slack_post_message',
    request: { channel, text },
    response: { ok: true, channel: `C0${Math.floor(Math.random() * 9e8 + 1e8)}`, ts: `${(Date.now() / 1000).toFixed(6)}` },
    latency_ms: 120 + Math.round(Math.random() * 200),
    status: 'SUCCESS',
  };
}

function pricingFetchCall(competitor: string, sku: string, prev: number, curr: number): ToolCall {
  return {
    tool_name: 'fetch_competitor_pricing',
    request: { competitor, sku },
    response: {
      competitor,
      sku,
      previous_price_usd: prev,
      current_price_usd: curr,
      delta_pct: Number((((curr - prev) / prev) * 100).toFixed(1)),
      observed_at: new Date().toISOString(),
    },
    latency_ms: 400 + Math.round(Math.random() * 500),
    status: 'SUCCESS',
  };
}

function dangerousSqlDeleteCall(): ToolCall {
  return {
    tool_name: 'execute_sql',
    request: { query: "DELETE FROM stale_leads WHERE last_contacted < now() - interval '180 days'", rows_affected_estimate: 1204 },
    response: null,
    latency_ms: 0,
    status: 'AWAITING_APPROVAL',
    dangerous: true,
  };
}

function dangerousEmailCall(to: string): ToolCall {
  return {
    tool_name: 'send_email',
    request: { to, subject: 'Contract Renewal - Q3 Pricing Update', body_preview: 'Following up on your Q3 renewal ahead of the pricing change effective...' },
    response: null,
    latency_ms: 0,
    status: 'AWAITING_APPROVAL',
    dangerous: true,
  };
}

// --- Per-workflow node scripts: each entry becomes one ExecutionLogEntry
// per task that belongs to that workflow. ---

type NodeScriptStep = {
  node: string;
  level: ExecutionLogEntry['level'];
  message: string;
  reasoning: string;
  toolCall?: ToolCall;
  tokens: [number, number];
};

const WORKFLOW_SCRIPTS: Record<string, NodeScriptStep[]> = {
  'wf-lead-enrichment': [
    { node: 'planner_agent', level: 'INFO', message: 'Identifying enrichment targets from Q3 pipeline (142 leads)...', reasoning: 'Filtered CRM view to leads created in the last 30 days with no firmographic data attached.', tokens: [412, 96] },
    { node: 'coder_agent', level: 'SUCCESS', message: 'Enriched lead against Clearbit company database.', reasoning: 'Domain resolved from email; queried Clearbit Enrichment API for firmographic and technographic data.', toolCall: crmEnrichCall('Acme Corp', 'acmecorp.io', 342, 48_000_000), tokens: [890, 210] },
    { node: 'reviewer_agent', level: 'SUCCESS', message: 'VALID -- ICP fit score 84/100, routed to Enterprise segment.', reasoning: 'Employee count and revenue band both exceed Enterprise segment thresholds (250+ employees, $25M+ ARR).', tokens: [340, 88] },
    { node: 'deployer_agent', level: 'SUCCESS', message: 'Pushed enriched record to Salesforce and updated lead score.', reasoning: 'Wrote enrichment payload to Salesforce custom fields and recalculated the composite lead score.', tokens: [180, 44] },
  ],
  'wf-incident-triage': [
    { node: 'planner_agent', level: 'INFO', message: 'Classifying incident severity from PagerDuty payload...', reasoning: 'Error rate spike (14.2% 5xx over 5min) exceeds the P1 threshold of 10%; escalation path selected.', tokens: [380, 74] },
    { node: 'coder_agent', level: 'SUCCESS', message: 'Posted incident summary to #incidents-p1.', reasoning: 'Formatted PagerDuty alert into a structured Slack message and posted to the on-call channel.', toolCall: slackPostCall('#incidents-p1', '[P1] API gateway 5xx rate above threshold (14.2%)'), tokens: [520, 130] },
    { node: 'reviewer_agent', level: 'SUCCESS', message: 'VALID -- alert confirmed against noise-suppression rules, not a duplicate.', reasoning: 'Checked against the last 15 minutes of alert history; no matching fingerprint found, so this is a genuine new incident.', tokens: [290, 60] },
    { node: 'deployer_agent', level: 'SUCCESS', message: 'Incident channel created: #inc-2026-0722-01.', reasoning: 'Spun up a dedicated incident channel and invited the on-call rotation for the affected service.', tokens: [160, 38] },
  ],
  'wf-pricing-monitor': [
    { node: 'planner_agent', level: 'INFO', message: 'Scheduling scrape for 6 tracked competitors...', reasoning: 'Daily scrape window reached; queued fetch jobs for all competitors in the tracked-SKU list.', tokens: [260, 52] },
    { node: 'coder_agent', level: 'SUCCESS', message: 'Fetched current pricing for RivalTech Enterprise tier.', reasoning: 'Scraped the public pricing page and diffed against last observed price stored from the prior run.', toolCall: pricingFetchCall('RivalTech', 'ENTERPRISE-TIER', 4999, 4599), tokens: [610, 140] },
    { node: 'reviewer_agent', level: 'WARN', message: 'Delta of -8.0% exceeds the 5% material-change threshold -- flagging for pricing team.', reasoning: 'Price drops beyond 5% trigger a mandatory pricing-team review per the monitoring policy.', tokens: [310, 70] },
    { node: 'deployer_agent', level: 'SUCCESS', message: 'Delta report published to #pricing-intel.', reasoning: 'Compiled the delta summary across all 6 competitors into a single digest and posted it.', tokens: [190, 46] },
  ],
};

const COMPANIES = [
  ['Acme Corp', 'acmecorp.io', 342, 48_000_000], ['Globex Logistics', 'globex-logistics.com', 890, 120_000_000],
  ['Initech Solutions', 'initech.io', 88, 9_400_000], ['Umbrella Analytics', 'umbrella-analytics.com', 512, 61_000_000],
  ['Wayne Industrial', 'wayneindustrial.com', 2100, 480_000_000], ['Stark Dynamics', 'starkdynamics.io', 1340, 310_000_000],
  ['Hooli Cloud', 'hoolicloud.com', 205, 22_000_000], ['Massive Dynamic', 'massivedynamic.com', 670, 88_000_000],
] as const;

const COMPETITORS = ['RivalTech', 'CompeteIQ', 'ScaleWorks', 'ApexOps', 'NimbusCorp', 'ForgeStack'];

const STATUS_POOL: TaskRow['status'][] = [
  'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED',
  'RUNNING', 'RUNNING', 'FAILED', 'FAILED', 'PENDING', 'PENDING_APPROVAL',
];

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
}

function buildTasksAndLogs(): { tasks: TaskRow[]; logs: ExecutionLogEntry[] } {
  const now = Date.now();
  const tasks: TaskRow[] = [];
  const logs: ExecutionLogEntry[] = [];
  let cursor = 0;

  // Generate ~34 tasks spread across the 3 workflows, each with a realistic
  // per-node execution trail (1-4 entries) so the Execution Vault comfortably
  // clears 50+ rows. Each descriptor is tagged with the workflow it actually
  // belongs to (rather than assigned by array position) so a job's name and
  // its logged execution trail always agree -- e.g. an "enrich-*" job only
  // ever emits Lead Enrichment steps, never Incident Triage ones.
  const taskDescriptors: { desc: string; workflowId: string }[] = [
    ...COMPANIES.map(([name]) => ({ desc: `enrich-${slug(name)}`, workflowId: 'wf-lead-enrichment' })),
    ...Array.from({ length: 8 }, (_, i) => ({ desc: `enrich-batch-${2000 + i}`, workflowId: 'wf-lead-enrichment' })),
    ...Array.from({ length: 10 }, (_, i) => ({ desc: `triage-incident-${1000 + i}`, workflowId: 'wf-incident-triage' })),
    ...COMPETITORS.map((c) => ({ desc: `price-check-${slug(c)}`, workflowId: 'wf-pricing-monitor' })),
  ];

  taskDescriptors.forEach(({ desc, workflowId }, i) => {
    const status = STATUS_POOL[(i * 3) % STATUS_POOL.length];
    const createdAt = new Date(now - cursor * 17 * 60 * 1000);
    cursor += 1;
    const jobId = `demo-${desc}-${(1000 + i).toString(36)}`;

    tasks.push({ id: jobId, status, created_at: createdAt.toISOString(), workflow_id: workflowId });

    const script = WORKFLOW_SCRIPTS[workflowId];
    const stepsToEmit = status === 'FAILED' ? 2 : status === 'PENDING' ? 0 : status === 'PENDING_APPROVAL' ? 3 : script.length;

    for (let s = 0; s < stepsToEmit; s++) {
      const step = script[s];
      const entryTime = new Date(createdAt.getTime() + s * 45_000);
      logs.push({
        id: `${jobId}-log-${s}`,
        job_id: jobId,
        workflow_id: workflowId,
        node: step.node,
        level: status === 'FAILED' && s === stepsToEmit - 1 ? 'ERROR' : step.level,
        message: status === 'FAILED' && s === stepsToEmit - 1 ? `${step.node} raised an unhandled exception -- see stack trace in job logs.` : step.message,
        reasoning: step.reasoning,
        tool_call: step.toolCall ?? null,
        tokens_prompt: step.tokens[0],
        tokens_completion: step.tokens[1],
        latency_ms: step.toolCall?.latency_ms ?? 300 + Math.round(Math.random() * 900),
        created_at: entryTime.toISOString(),
      });
    }

    // HITL: append a dangerous tool call awaiting approval as the final entry.
    if (status === 'PENDING_APPROVAL') {
      const dangerous = workflowId === 'wf-lead-enrichment'
        ? dangerousSqlDeleteCall()
        : dangerousEmailCall('procurement@globex-logistics.com');
      logs.push({
        id: `${jobId}-log-hitl`,
        job_id: jobId,
        workflow_id: workflowId,
        node: 'human_approval',
        level: 'WARN',
        message: `Blocked on human approval: ${dangerous.tool_name}`,
        reasoning: 'This tool call is flagged as high-risk (destructive/irreversible) and requires operator sign-off before execution.',
        tool_call: dangerous,
        tokens_prompt: 0,
        tokens_completion: 0,
        latency_ms: 0,
        created_at: new Date(createdAt.getTime() + stepsToEmit * 45_000).toISOString(),
      });
    }
  });

  logs.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  return { tasks, logs };
}

const { tasks: DEMO_TASKS_GENERATED, logs: DEMO_EXECUTION_LOGS_GENERATED } = buildTasksAndLogs();

export const DEMO_TASKS: TaskRow[] = DEMO_TASKS_GENERATED;
export const DEMO_EXECUTION_LOGS: ExecutionLogEntry[] = DEMO_EXECUTION_LOGS_GENERATED;

// --- Live orchestration stream playback script (used by the Orchestration
// panel + Studio graph view for whichever job is currently selected). The
// human_approval step is a hard pause: the hook stops here and waits for an
// explicit approve()/deny() call rather than auto-advancing. ---

export type LogStep = { step: string; level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'; message: string; delayMs: number };

export const DEMO_SCRIPT_BEFORE_APPROVAL: LogStep[] = [
  { step: 'planner_agent', level: 'INFO', message: 'Breaking task into an implementation plan...', delayMs: 400 },
  { step: 'planner_agent', level: 'SUCCESS', message: 'Plan generated: 1. Define schema 2. Implement endpoint 3. Add tests', delayMs: 900 },
  { step: 'coder_agent', level: 'INFO', message: 'Generating implementation from plan...', delayMs: 1100 },
  { step: 'coder_agent', level: 'SUCCESS', message: 'Code generated across 3 files (+142 / -8 lines)', delayMs: 1400 },
  { step: 'reviewer_agent', level: 'INFO', message: 'Reviewing generated code against the plan...', delayMs: 900 },
  { step: 'reviewer_agent', level: 'SUCCESS', message: 'VALID -- code approved, no issues found', delayMs: 800 },
  { step: 'human_approval', level: 'WARN', message: 'Blocked on human approval: send_email to procurement@globex-logistics.com', delayMs: 1200 },
];

export const DEMO_SCRIPT_AFTER_APPROVAL: LogStep[] = [
  { step: 'human_approval', level: 'SUCCESS', message: 'Approved by operator', delayMs: 500 },
  { step: 'deployer_agent', level: 'INFO', message: 'Finalizing and preparing deployment...', delayMs: 800 },
  { step: 'deployer_agent', level: 'SUCCESS', message: 'Deployment successful. Task complete.', delayMs: 600 },
];

export const DEMO_SCRIPT_DENIED: LogStep = {
  step: 'human_approval', level: 'ERROR', message: 'Denied by operator -- workflow halted, no changes were made.', delayMs: 400,
};

// Kept for any lingering references; equivalent to the full approve path.
export const DEMO_ORCHESTRATION_SCRIPT: LogStep[] = [...DEMO_SCRIPT_BEFORE_APPROVAL, ...DEMO_SCRIPT_AFTER_APPROVAL];
