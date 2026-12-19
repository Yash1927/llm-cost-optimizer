// The evidence behind every quality judgement: task-specific test results and blind human votes.
// Every value is copied from the page in its source's `url` (or the model's own page) on BENCHMARKS_CHECKED_ON.
// A missing value means the source had no result for that model; it is never filled in by hand.

export const BENCHMARKS_CHECKED_ON = "2026-12-19";

/** "percent": a pass rate or score out of 100. "elo": a rating where 400 points means 10-to-1 odds of winning. */
export type Scale = "percent" | "elo";

/** "test": the model is run on fixed tasks and graded. "votes": people compare two blind answers and pick one. */
export type EvidenceKind = "test" | "votes";

export interface BenchmarkSource {
  name: string;
  publisher: string;
  kind: EvidenceKind;
  scale: Scale;
  url: string;
  about: string;
}

export const SOURCES = {
  frontierCode: {
    name: "FrontierCode-AA 2.0",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/frontiercode-2-0",
    about: "132 changes to real open-source repositories, graded on whether a maintainer would merge them.",
  },
  terminalBench: {
    name: "Terminal-Bench 4.1",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/terminalbench-4-1",
    about: "66 multi-step tasks in a real terminal (software, ML, security), each passed or failed by a test suite.",
  },
  automationBench: {
    name: "AutomationBench-AA",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/automationbench-aa",
    about: "100 multi-step business workflows calling Gmail, Sheets, Salesforce, Slack and other APIs; any guardrail violation scores zero.",
  },
  briefcase: {
    name: "AA-Briefcase v1.1",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "elo",
    url: "https://artificialanalysis.ai/evaluations/aa-briefcase",
    about: "91 long knowledge-work tasks (memos, spreadsheets, decks) from thousands of input files, graded by rubric and head-to-head comparison.",
  },
  gdpPdf: {
    name: "GDP.pdf v1.1",
    publisher: "Artificial Analysis (benchmark by Surge AI)",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/gdp-pdf",
    about: "100 professional questions about one long PDF each; an attempt passes only if it meets every grading criterion.",
  },
  mlcr: {
    name: "MLCR-AA",
    publisher: "Artificial Analysis (benchmark by Wisedocs)",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/mlcr-aa",
    about: "Reasoning over long, fragmented records of 25,000 to 64,000 tokens; passes when complete and free of contradictions with the record.",
  },
  omniAccuracy: {
    name: "AA-Omniscience v1.1 accuracy",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/omniscience",
    about: "Share of business-domain factual questions answered correctly.",
  },
  nonHallucination: {
    name: "AA-Omniscience v1.1 non-hallucination rate",
    publisher: "Artificial Analysis",
    kind: "test",
    scale: "percent",
    url: "https://artificialanalysis.ai/evaluations/omniscience",
    about: "How often the model says it does not know instead of making up an answer, when it does not know.",
  },
  arenaCoding: {
    name: "LMArena text, Coding category",
    publisher: "LMArena",
    kind: "votes",
    scale: "elo",
    url: "https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset",
    about: "Blind head-to-head votes by real users on coding prompts. Leaderboard published 18 December 2026.",
  },
  arenaMultiTurn: {
    name: "LMArena text, Multi-Turn category",
    publisher: "LMArena",
    kind: "votes",
    scale: "elo",
    url: "https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset",
    about: "Blind votes on conversations of several turns, the closest match to assistants and support bots. Published 18 December 2026.",
  },
  arenaInstructions: {
    name: "LMArena text, Instruction Following category",
    publisher: "LMArena",
    kind: "votes",
    scale: "elo",
    url: "https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset",
    about: "Blind votes on prompts with explicit format and content rules. Published 18 December 2026.",
  },
  arenaLongerQuery: {
    name: "LMArena text, Longer Query category",
    publisher: "LMArena",
    kind: "votes",
    scale: "elo",
    url: "https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset",
    about: "Blind votes on long prompts (pasted documents, long context). Published 18 December 2026.",
  },
} as const satisfies Record<string, BenchmarkSource>;

export type SourceId = keyof typeof SOURCES;

export interface ModelEvidence {
  /** The Artificial Analysis page the test results come from, and the exact setting it shows. */
  aa?: { url: string; variant: string };
  /** The LMArena row name the votes come from. */
  arena?: { variant: string };
  values: Partial<Record<SourceId, number>>;
}

const aa = (slug: string, variant: string) => ({ url: `https://artificialanalysis.ai/models/${slug}`, variant });

/** Results per model id. Artificial Analysis values are for the model's best reasoning setting, as its page shows them. */
export const EVIDENCE: Record<string, ModelEvidence> = {
  "openai/gpt-6.3-astra": {
    aa: aa("gpt-6-3-astra", "GPT-6.3 Astra (Persistent; MLCR-AA at Max)"),
    arena: { variant: "GPT-6.3 Astra (Max)" },
    values: {
      frontierCode: 48.1, terminalBench: 63.6, automationBench: 84.5, briefcase: 1736, gdpPdf: 47.8, mlcr: 41.1,
      omniAccuracy: 66.23, nonHallucination: 33.66,
      arenaCoding: 1561.7, arenaMultiTurn: 1565.08, arenaInstructions: 1542.61, arenaLongerQuery: 1550.12,
    },
  },
  "openai/gpt-6.2-sol": {
    aa: aa("gpt-6-2-sol", "GPT-6.2 Sol (Max)"),
    arena: { variant: "GPT-6.2 Sol (Max)" },
    values: {
      frontierCode: 44.4, terminalBench: 60.1, automationBench: 68.9, briefcase: 1607, gdpPdf: 44.8, mlcr: 37.2,
      omniAccuracy: 61.63, nonHallucination: 44.57,
      arenaCoding: 1449.1, arenaMultiTurn: 1412.84, arenaInstructions: 1423.25, arenaLongerQuery: 1424.84,
    },
  },
  "openai/gpt-6.1-terra": {
    aa: aa("gpt-6-1-terra", "GPT-6.1 Terra (Max)"),
    arena: { variant: "GPT-6.1 Terra (Max)" },
    values: {
      frontierCode: 42.1, terminalBench: 56.6, automationBench: 64.0, briefcase: 1396, gdpPdf: 42.6, mlcr: 30.6,
      omniAccuracy: 47.63, nonHallucination: 65.5,
      arenaCoding: 1476.4, arenaMultiTurn: 1432.05, arenaInstructions: 1437.07, arenaLongerQuery: 1440.64,
    },
  },
  "openai/gpt-6-luna": {
    aa: aa("gpt-6-luna", "GPT-6 Luna (Max)"),
    arena: { variant: "GPT-6 Luna (Max)" },
    values: {
      frontierCode: 25.2, terminalBench: 12.6, automationBench: 45.9, briefcase: 1335, gdpPdf: 39.4, mlcr: 26.1,
      omniAccuracy: 39.63, nonHallucination: 20.65,
      arenaCoding: 1429.73, arenaMultiTurn: 1393.34, arenaInstructions: 1400.92, arenaLongerQuery: 1401.4,
    },
  },
  "anthropic/claude-fable-5.2": {
    aa: aa("claude-fable-5-2", "Claude Fable 5.2 (Max)"),
    arena: { variant: "Claude Fable 5.2 (Max)" },
    values: {
      frontierCode: 48.8, terminalBench: 61.6, automationBench: 81.3, briefcase: 1776, gdpPdf: 43.6, mlcr: 43.9,
      omniAccuracy: 79.13, nonHallucination: 40.73,
      arenaCoding: 1493.3, arenaMultiTurn: 1465.09, arenaInstructions: 1488.77, arenaLongerQuery: 1497.42,
    },
  },
  "anthropic/claude-opus-5.5": {
    aa: aa("claude-opus-5-5", "Claude Opus 5.5 (Max)"),
    arena: { variant: "Claude Opus 5.5 (High)" },
    values: {
      frontierCode: 46.9, terminalBench: 59.1, automationBench: 64.7, briefcase: 1789, gdpPdf: 39.4, mlcr: 27.8,
      omniAccuracy: 65.5, nonHallucination: 49.66,
      arenaCoding: 1538.6, arenaMultiTurn: 1507.75, arenaInstructions: 1528.4, arenaLongerQuery: 1527.73,
    },
  },
  "anthropic/claude-sonnet-5.5": {
    aa: aa("claude-sonnet-5-5", "Claude Sonnet 5.5 (Max)"),
    arena: { variant: "Claude Sonnet 5.5 (xHigh)" },
    values: {
      frontierCode: 41.9, terminalBench: 65.2, automationBench: 69.3, briefcase: 1804, gdpPdf: 44.0, mlcr: 41.7,
      omniAccuracy: 51.47, nonHallucination: 56.73,
      arenaCoding: 1500.2, arenaMultiTurn: 1457.03, arenaInstructions: 1483.17, arenaLongerQuery: 1484.83,
    },
  },
  "anthropic/claude-haiku-5.5": {
    aa: aa("claude-haiku-5-5", "Claude Haiku 5.5 (Max)"),
    arena: { variant: "Claude Haiku 5.5 (High)" },
    values: {
      frontierCode: 34.9, terminalBench: 33.3, automationBench: 45.9, briefcase: 1567, gdpPdf: 35.8, mlcr: 35.0,
      omniAccuracy: 34.67, nonHallucination: 65.77,
      arenaCoding: 1453.49, arenaMultiTurn: 1389.62, arenaInstructions: 1408.41, arenaLongerQuery: 1396.22,
    },
  },
  "google/gemini-4-carbon": {
    aa: aa("gemini-4-carbon", "Gemini 4 Carbon (High)"),
    arena: { variant: "Gemini 4 Carbon (High)" },
    values: {
      frontierCode: 40.6, terminalBench: 66.2, automationBench: 77.5, briefcase: 1611, gdpPdf: 41.2, mlcr: 19.4,
      omniAccuracy: 58.27, nonHallucination: 88.58,
      arenaCoding: 1547.5, arenaMultiTurn: 1547.2, arenaInstructions: 1545.49, arenaLongerQuery: 1556.64,
    },
  },
  "google/gemini-4-hydrogen": {
    aa: aa("gemini-4-hydrogen", "Gemini 4 Hydrogen (Xhigh)"),
    arena: { variant: "Gemini 4 Hydrogen (xHigh)" },
    values: {
      frontierCode: 39.0, terminalBench: 55.1, automationBench: 85.4, briefcase: 1563, gdpPdf: 38.0, mlcr: 21.1,
      omniAccuracy: 50.47, nonHallucination: 91.52,
      arenaCoding: 1511.3, arenaMultiTurn: 1495.87, arenaInstructions: 1511.9, arenaLongerQuery: 1523.47,
    },
  },
  "google/gemini-3.8-flash": {
    aa: aa("gemini-3-8-flash", "Gemini 3.8 Flash (High)"),
    arena: { variant: "Gemini 3.8 Flash (High)" },
    values: {
      frontierCode: 18.7, terminalBench: 18.2, briefcase: 1205, mlcr: 10.6,
      omniAccuracy: 50.53, nonHallucination: 44.88,
      arenaCoding: 1509.8, arenaMultiTurn: 1504.44, arenaInstructions: 1494.48, arenaLongerQuery: 1508.63,
    },
  },
  "google/gemini-3.5-flash-lite": {
    aa: aa("gemini-3-5-flash-lite", "Gemini 3.5 Flash-Lite"),
    arena: { variant: "Gemini 3.5 Flash-Lite" },
    values: {
      frontierCode: 6.0, terminalBench: 1.0, automationBench: 34.1, briefcase: 659, mlcr: 10.6,
      omniAccuracy: 26.5, nonHallucination: 73.29,
      arenaCoding: 1453.6, arenaMultiTurn: 1446.81, arenaInstructions: 1420.47, arenaLongerQuery: 1435.38,
    },
  },
  "mistral/mistral-large-4": {
    aa: aa("mistral-large-4", "Mistral Large 4 (High)"),
    arena: { variant: "Mistral Large 4" },
    values: {
      frontierCode: 15.0, terminalBench: 24.7, automationBench: 58.8, briefcase: 1344, gdpPdf: 32.2, mlcr: 17.8,
      omniAccuracy: 26.0, nonHallucination: 71.8,
      arenaCoding: 1463.8, arenaMultiTurn: 1416.63, arenaInstructions: 1417.81, arenaLongerQuery: 1410.82,
    },
  },
  "mistral/mistral-small-4": {
    aa: aa("mistral-small-4", "Mistral Small 4 (Reasoning)"),
    values: {
      frontierCode: 0, terminalBench: 0, automationBench: 1.0, briefcase: 250, gdpPdf: 0, mlcr: 1.7,
      omniAccuracy: 21.37, nonHallucination: 33.45,
    },
  },
  "mistral/ministral-3-3b": {
    aa: aa("ministral-3-3b", "Ministral 3 3B"),
    values: { terminalBench: 0, automationBench: 0.7, briefcase: 0, gdpPdf: 0, mlcr: 0 },
  },
  "deepseek/deepseek-v4-pro": {
    aa: aa("deepseek-v4-pro", "DeepSeek V4 Pro 0813 (Max)"),
    arena: { variant: "DeepSeek-V4-Pro (High, 20260813)" },
    values: {
      frontierCode: 17.1, terminalBench: 14.1, automationBench: 52.7, briefcase: 1250,
      omniAccuracy: 45.2, nonHallucination: 5.9,
      arenaCoding: 1467.1, arenaMultiTurn: 1453.43, arenaInstructions: 1447.8, arenaLongerQuery: 1457.13,
    },
  },
  "deepseek/deepseek-flash": {
    aa: aa("deepseek-v4-1-flash", "DeepSeek V4.1 Flash 1214 (Max)"),
    values: {
      frontierCode: 28.4, terminalBench: 53.0, automationBench: 75.8, briefcase: 1634, gdpPdf: 38.8, mlcr: 32.2,
      omniAccuracy: 38.77, nonHallucination: 35.82,
    },
  },
  "groq/gpt-oss-120b": {
    aa: aa("gpt-oss-120b", "gpt-oss-120b (High)"),
    arena: { variant: "gpt-oss-120b" },
    values: {
      frontierCode: 0, terminalBench: 0, automationBench: 0.2, briefcase: 0, gdpPdf: 4.2, mlcr: 1.7,
      omniAccuracy: 21.67, nonHallucination: 13.06,
      arenaInstructions: 1317.93, arenaLongerQuery: 1319.25,
    },
  },
  "groq/gpt-oss-20b": {
    aa: aa("gpt-oss-20b", "gpt-oss-20b (High)"),
    values: { terminalBench: 0, automationBench: 0.2, briefcase: 0, gdpPdf: 2.0, mlcr: 1.1 },
  },
};
