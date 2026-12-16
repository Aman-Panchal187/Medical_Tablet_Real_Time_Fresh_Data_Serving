import { config } from '../config.js';
import { LookupError } from './errors.js';
import { SearchError, searchTrustedPages } from './search.js';

export const TOOL_NAME = 'search_trusted_medical_sites';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
// Small excerpts keep each request under Groq's free tokens-per-minute limit.
const SEARCH_OPTIONS = { maxResults: 3, maxChars: 1500 };
const MAX_ATTEMPTS = 4;
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

const TOOLS = [
  {
    type: 'function',
    function: {
      name: TOOL_NAME,
      description:
        'Search trusted medical websites (official drug labels, clinical references, Indian pharmacy sites) and return page text. Use short, specific queries such as "Dolo 650 paracetamol uses dosage side effects".',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query: the medicine name plus what to look up.' },
        },
        required: ['query'],
      },
    },
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function mapError(status, body) {
  console.error('Groq error:', status, String(body).slice(0, 400));
  if (status === 429) {
    return new LookupError('The AI quota was reached. Please wait a minute and try again.', 429);
  }
  if (status === 401 || status === 403) {
    return new LookupError('The AI service rejected the API key. Check GROQ_API_KEY.', 502);
  }
  if (status === 404) {
    return new LookupError(`The AI model "${config.groqModel}" is not available. Check GROQ_MODEL.`, 502);
  }
  if (status === 400 || status === 413 || status === 422) {
    return new LookupError('The AI service rejected the request. Please try again.', 502);
  }
  return new LookupError('The AI service is unavailable right now. Please try again.', 502);
}

// One chat-completions call, retrying temporary errors (honours Retry-After).
async function chat(body) {
  let lastStatus = 0;
  let lastText = '';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let res;
    try {
      res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.groqApiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000),
      });
    } catch (err) {
      console.error('Groq request failed:', err.message);
      throw new LookupError('The AI service could not be reached. Please try again.', 502);
    }
    if (res.ok) return res.json();

    lastStatus = res.status;
    lastText = await res.text().catch(() => '');

    // The model answered in the wrong format: recover its JSON answer if it is in the error.
    if (res.status === 400 && lastText.includes('tool_use_failed')) {
      const salvaged = salvage(lastText);
      if (salvaged) return { salvaged };
    }
    if (!RETRYABLE.has(res.status) || attempt === MAX_ATTEMPTS) break;

    const retryAfter = Number(res.headers.get('retry-after'));
    const waitMs = Math.min(20000, (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 2 * attempt) * 1000 + 1000);
    await sleep(waitMs);
  }
  throw mapError(lastStatus, lastText);
}

// gpt-oss sometimes returns its final JSON as a call to a tool named "json"; recover it.
function salvage(errorText) {
  try {
    const failed = JSON.parse(errorText)?.error?.failed_generation;
    if (typeof failed !== 'string') return null;
    const obj = JSON.parse(failed);
    if (obj && obj.name === 'json' && obj.arguments && typeof obj.arguments === 'object') {
      return JSON.stringify(obj.arguments);
    }
    if (obj && typeof obj === 'object' && 'found' in obj) return failed;
  } catch {
    // not recoverable
  }
  return null;
}

/**
 * Agent loop: Groq asks for the search tool, our backend runs it on Tavily
 * (trusted domains only), and Groq answers using only those pages.
 */
export async function runToolLoop({ systemInstruction, prompt, maxSearches, minSearches = 1 }) {
  if (!config.groqApiKey) {
    throw new LookupError('GROQ_API_KEY is not configured on the server. Add it to server/.env and restart.', 503);
  }

  const pagesById = new Map();
  const urlToId = new Map();
  const queries = [];
  let searches = 0;

  async function runSearchTool(args) {
    const query = typeof args?.query === 'string' ? args.query.trim().slice(0, 160) : '';
    if (!query) return { error: 'query is required' };
    if (searches >= maxSearches) {
      return { error: 'Search limit reached. Answer using the pages already returned.' };
    }
    searches += 1;
    queries.push(query);

    let result;
    try {
      result = await searchTrustedPages(query, SEARCH_OPTIONS);
    } catch (err) {
      if (err instanceof SearchError) throw new LookupError(err.message, err.status);
      throw err;
    }

    const out = [];
    for (const p of result.pages) {
      let id = urlToId.get(p.url);
      if (!id) {
        id = pagesById.size + 1;
        urlToId.set(p.url, id);
        pagesById.set(id, p);
      }
      out.push({ id, domain: p.domain, title: p.title, text: p.text });
    }
    return { pages: out, note: out.length ? undefined : 'No trusted pages found.' };
  }

  const messages = [
    { role: 'system', content: systemInstruction },
    { role: 'user', content: prompt },
  ];
  let finalText = null;

  for (let turn = 0; turn < maxSearches + 2; turn += 1) {
    const mustSearch = searches < minSearches;
    const searchesLeft = searches < maxSearches;

    const body = {
      model: config.groqModel,
      messages,
      temperature: 0.1,
      ...(config.groqModel.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
    };
    // Only offer the tool while searches remain; force it for the very first call.
    if (searchesLeft) {
      body.tools = TOOLS;
      body.tool_choice = mustSearch && searches === 0 ? 'required' : 'auto';
    }

    const data = await chat(body);
    if (data.salvaged) {
      finalText = data.salvaged;
      break;
    }

    const message = data.choices?.[0]?.message;
    const calls = message?.tool_calls || [];
    if (calls.length === 0) {
      finalText = message?.content ?? null;
      break;
    }

    messages.push({ role: 'assistant', content: message.content ?? null, tool_calls: calls });
    for (const call of calls) {
      let args = {};
      try {
        args = JSON.parse(call.function?.arguments || '{}');
      } catch {
        // leave args empty; the tool reports "query is required"
      }
      const output =
        call.function?.name === TOOL_NAME ? await runSearchTool(args) : { error: 'Unknown tool' };
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(output) });
    }
  }

  return { finalText, pagesById, queries };
}
