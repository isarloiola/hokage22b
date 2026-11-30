/**
 * HOKAGE22B Official JavaScript SDK v2.0 (ES Module)
 * Compatível com Next.js, React, Vite, Deno e Node.js 18+.
 * Documentação: https://hokage22b.com/construir
 */

const DEFAULT_BASE_URL = 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api';
const DEFAULT_APP_NAME = 'hokage-sdk-esm/2.0.0';

function buildQuery(params) {
  if (!params) return '';
  const pairs = [];
  for (const key of Object.keys(params)) {
    const val = params[key];
    if (val !== undefined && val !== null && val !== '') {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`);
    }
  }
  return pairs.length ? `?${pairs.join('&')}` : '';
}

function normalizeExcludeSocials(raw) {
  return Array.isArray(raw) ? raw.join(',') : raw;
}

export function createHokageClient(config = {}) {
  let baseUrl = String(config.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  let appName = String(config.appName || DEFAULT_APP_NAME).trim();
  const fetchImpl = config.fetch || globalThis.fetch;

  async function request(path, params, fetchOpts = {}) {
    const url = `${baseUrl}${path}${buildQuery(params)}`;
    const headers = {
      Accept: 'application/json',
      'X-Hokage-Client': appName,
      ...(fetchOpts.headers || {}),
    };
    const res = await fetchImpl(url, { method: 'GET', ...fetchOpts, headers });
    const json = await res.json();
    if (!res.ok || json.ok === false) {
      const err = new Error(json?.error || 'HOKAGE22B API Error');
      err.code = json?.code || `HTTP_${res.status}`;
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function requestRawJson(path) {
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Hokage-Client': appName,
      },
    });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    return res.json();
  }

  return {
    version: '2.0.0',
    getBaseUrl() {
      return baseUrl;
    },
    setBaseUrl(url) {
      if (typeof url === 'string' && url.trim()) baseUrl = url.replace(/\/+$/, '');
    },
    setAppName(name) {
      if (typeof name === 'string' && name.trim()) appName = name.trim();
    },
    health() {
      return request('/v1/health');
    },
    async getPassport(username, options = {}) {
      const r = await request('/v1/passaportes', {
        u: username,
        include_avatar: options.includeAvatar === false ? 'false' : options.include_avatar,
        exclude_socials: normalizeExcludeSocials(options.excludeSocials || options.exclude_socials),
        exclude_community_links: options.excludeCommunityLinks || options.exclude_community_links ? 'true' : undefined,
      });
      return r.data.passport;
    },
    async listPassports(options = {}) {
      const r = await request('/v1/passaportes', {
        limit: options.limit,
        offset: options.offset,
        tier: options.tier,
        has_map_of_pi: options.hasMapOfPi || options.has_map_of_pi ? '1' : undefined,
        include_avatar: options.includeAvatar === false ? 'false' : options.include_avatar,
        exclude_socials: normalizeExcludeSocials(options.excludeSocials || options.exclude_socials),
        exclude_community_links: options.excludeCommunityLinks || options.exclude_community_links ? 'true' : undefined,
      });
      return r.data;
    },
    async getMonteHokage(options = {}) {
      const r = await request('/v1/monte-hokage', {
        limit: options.limit,
        include_avatar: options.includeAvatar === false ? 'false' : options.include_avatar,
      });
      return r.data;
    },
    async listVila(filters) {
      const r = await request('/v1/vila', filters);
      return r.data;
    },
    async validateWallet(address, options = {}) {
      if (String(options.method || 'POST').toUpperCase() === 'GET') {
        const r = await request('/v1/tools/validate-wallet', { address });
        return r.data;
      }
      const r = await request('/v1/tools/validate-wallet', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: String(address || '') }),
      });
      return r.data;
    },
    async getPiPrice(currency = 'BRL') {
      const r = await request('/v1/tools/pi-price', { currency });
      return r.data;
    },
    async convertPrice(options) {
      const r = await request('/v1/tools/convert', {
        amount: options?.amount,
        from: options?.from || 'PI',
        to: options?.to || 'BRL',
      });
      return r.data;
    },
    getAvatarUrl(username) {
      const clean = String(username || '').trim().replace(/^@+/, '').toLowerCase();
      return `${baseUrl}/v1/passaportes/avatar${buildQuery({ u: clean })}`;
    },
    getBadgeUrl(username, options = {}) {
      const clean = String(username || '').trim().replace(/^@+/, '').toLowerCase();
      return `${baseUrl}/v1/badge${buildQuery({
        u: clean,
        theme: options.theme || 'dark',
        label: options.label,
      })}`;
    },
    getOpenApiSpec() {
      return requestRawJson('/v1/openapi.json');
    },
    async getStats() {
      const r = await request('/v1/stats');
      return r.data;
    },
  };
}

export const HokageSDK = createHokageClient();
export default HokageSDK;
