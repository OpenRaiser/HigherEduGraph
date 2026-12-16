#!/usr/bin/env node
/**
 * HigherEduGraph Zero-Dependency Stdio MCP Server (JSON-RPC 2.0)
 * Exposes 5 structured higher-education knowledge graph tools.
 */
import readline from 'node:readline';
import { HigherEduGraphEngine } from './engine.mjs';

const SERVER_INFO = { name: 'higher-edugraph', version: '1.2.0' };
const PROTOCOL_VERSION = '2024-11-05';

const TOOLS = [
  {
    name: 'heg_search',
    description: 'Search HigherEduGraph v1.2.0 (3,673 university/graduate concept views across 10 disciplines) by Chinese name, English name, branch, or merged alias.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Chinese or English keyword, concept name, or alias' },
        discipline: { type: 'string', description: 'Optional discipline slug (mathematics, physics, computer-science, electrical-engineering, mechanical-engineering, chemistry, biology, medicine, economics-finance, law)' },
        tier: { type: 'string', description: 'Optional academic tier (undergrad_intro, undergrad_core, grad_foundational, research_bridge)' },
        limit: { type: 'integer', default: 10, minimum: 1, maximum: 50 },
      },
      required: ['query'],
    },
  },
  {
    name: 'heg_get_concept',
    description: 'Retrieve full ConceptView, textbook-grade KeyPoints (conditions, boundaries, pitfalls, counterexamples), hard/recommended prerequisites, successors, and canonical textbook topic guides. Resolves merged aliases automatically.',
    inputSchema: {
      type: 'object',
      properties: {
        view_id: { type: 'string', description: 'Canonical view_id (e.g., view.mathematics.fourier-transform) or merged alias ID' },
      },
      required: ['view_id'],
    },
  },
  {
    name: 'heg_check_boundaries',
    description: 'Audit when a university/graduate method, theorem, or legal rule applies or fails: returns applicability conditions, boundary assumptions, common pitfalls, concrete counterexamples, and canonical reference guides.',
    inputSchema: {
      type: 'object',
      properties: {
        concept: { type: 'string', description: 'Canonical view_id or concept search phrase (e.g. view.mathematics.central-limit-theorem or "中心极限定理")' },
      },
      required: ['concept'],
    },
  },
  {
    name: 'heg_learning_path',
    description: 'Compute a feasible topological learning sequence on the acyclic hard-prerequisite DAG for a target concept, optionally pruning already-mastered concepts. Recommended prerequisites and cross-discipline bridges are returned separately.',
    inputSchema: {
      type: 'object',
      properties: {
        target_view_id: { type: 'string', description: 'Target concept view_id' },
        known_view_ids: { type: 'array', items: { type: 'string' }, description: 'Optional list of already-mastered view_ids to prune' },
      },
      required: ['target_view_id'],
    },
  },
  {
    name: 'heg_diagnose_gaps',
    description: 'Given one or more target or missed concepts and an optional mastered set, rank shared unmet hard-prerequisite candidate gaps across disciplines.',
    inputSchema: {
      type: 'object',
      properties: {
        target_view_ids: { type: 'array', items: { type: 'string' }, minItems: 1, description: 'One or more target/missed concept view_ids' },
        known_view_ids: { type: 'array', items: { type: 'string' }, description: 'Optional already-mastered view_ids' },
        limit: { type: 'integer', default: 8, minimum: 1, maximum: 30 },
      },
      required: ['target_view_ids'],
    },
  },
];

let enginePromise = null;
const getEngine = () => (enginePromise ??= HigherEduGraphEngine.load());

async function callTool(name, args = {}) {
  const eng = await getEngine();
  if (name === 'heg_search') return eng.search(args.query, { discipline: args.discipline || '', tier: args.tier || '', limit: args.limit || 10 });
  if (name === 'heg_get_concept') return eng.getConcept(args.view_id);
  if (name === 'heg_check_boundaries') return eng.checkBoundaries(args.concept ?? args.view_id_or_query ?? '');
  if (name === 'heg_learning_path') return eng.learningPath(args.target_view_id, args.known_view_ids || []);
  if (name === 'heg_diagnose_gaps') return eng.diagnoseGaps(args.target_view_ids || [], args.known_view_ids || [], args.limit || 8);
  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (method === 'notifications/initialized') return;
  try {
    if (method === 'initialize') {
      return send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    }
    if (method === 'ping') {
      return send({ jsonrpc: '2.0', id, result: {} });
    }
    if (method === 'tools/list') {
      return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    }
    if (method === 'tools/call') {
      const data = await callTool(params?.name, params?.arguments || {});
      return send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          isError: data?.found === false,
        },
      });
    }
    if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32603, message: String(err?.message || err) } });
    }
  }
}

// Pre-warm engine only when serving stdio
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const s = line.trim();
  if (!s) return;
  try {
    const msg = JSON.parse(s);
    handleMessage(msg);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
});
