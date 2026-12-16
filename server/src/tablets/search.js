import { config } from '../config.js';
import { TRUSTED_DOMAINS, isTrustedHost } from './trustedDomains.js';

export class SearchError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

const MAX_RESULTS = 5;
const MAX_CHARS_PER_PAGE = 8000;

/**
 * Searches ONLY the trusted domains (enforced by the search provider via
 * include_domains) and returns the page text. Results are verified again
 * here so nothing outside the allow-list can ever reach the LLM.
 */
export async function searchTrustedPages(query, { maxResults = MAX_RESULTS, maxChars = MAX_CHARS_PER_PAGE } = {}) {
  if (!config.tavilyApiKey) {
    throw new SearchError(
      'TAVILY_API_KEY is not configured on the server. Add it to server/.env and restart.',
      503,
    );
  }

  let res;
  try {
    res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.tavilyApiKey}`,
      },
      body: JSON.stringify({
        query,
        search_depth: 'basic',
        max_results: maxResults,
        include_domains: TRUSTED_DOMAINS,
        include_raw_content: true,
        include_answer: false,
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    throw new SearchError('The search service could not be reached. Please try again.', 502);
  }

  if (res.status === 429 || res.status === 432 || res.status === 433) {
    throw new SearchError('The search quota was reached. Please try again later.', 429);
  }
  if (res.status === 401 || res.status === 403) {
    throw new SearchError('The search service rejected the API key. Check TAVILY_API_KEY.', 502);
  }
  if (!res.ok) {
    console.error('Tavily error', res.status, await res.text().catch(() => ''));
    throw new SearchError('The search service failed. Please try again.', 502);
  }

  const data = await res.json();
  const pages = [];
  for (const r of data.results || []) {
    let host = '';
    try {
      host = new URL(r.url).hostname;
    } catch {
      continue;
    }
    if (!isTrustedHost(host)) continue; // defense in depth

    const text = String(r.raw_content || r.content || '').trim();
    if (text.length < 80) continue; // nothing useful to read

    pages.push({
      title: r.title || host,
      url: r.url,
      domain: host.replace(/^www\./, ''),
      text: text.slice(0, maxChars),
    });
  }
  return { pages, query: data.query || query };
}
