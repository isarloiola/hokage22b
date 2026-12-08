export const API_VERSION = "v1";
export const MAX_LIMIT = 50;
export const DEFAULT_LIMIT = 20;
export const SITE_ORIGIN = "https://hokage22b.com";
export const DEFAULT_API_BASE = "https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api";

export const PUBLIC_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hokage-client, if-none-match",
};

export type JourneyTier = "hokage" | "construtor" | "pioneiro";
export type CurrencyCode = "PI" | "BRL" | "USD" | "EUR";
export type WalletErrorCode =
  | "OK"
  | "SECRET_KEY_DETECTED"
  | "INVALID_PREFIX"
  | "INVALID_LENGTH"
  | "INVALID_CHECKSUM";

export interface WalletValidationResult {
  valid: boolean;
  is_secret_key: boolean;
  error_code: WalletErrorCode;
  reason: string;
  address: string;
}

export interface PassportProduct {
  title: string;
  price: string | null;
  price_pi: unknown;
  price_fiat: string | null;
  badge: string | null;
  link: string | null;
  cta: string | null;
  description: string | null;
  image_url: string | null;
}

export interface ProjectedPassport {
  username: string;
  handle: string;
  profile_url: string;
  journey_tier: JourneyTier;
  level_name: unknown;
  reputation_score: number;
  bio: unknown;
  avatar_url: string | null;
  avatar_image_url: string | null;
  wallet_address: string | null;
  map_of_pi_url: string | null;
  socials: {
    whatsapp_url: string | null;
    youtube_url: string | null;
    twitter_url: string | null;
    instagram_url: string | null;
  };
  products: PassportProduct[];
  auth_provider: unknown;
  is_pi_verified: boolean;
  updated_at: unknown;
}

export interface PassportProjectionOptions {
  includeAvatar?: boolean;
  apiBaseUrl?: string;
  excludeSocials?: Set<string>;
  excludeCommunityLinks?: boolean;
}

export interface PiPriceData {
  price?: number | null;
  price_usd?: number | null;
  currency?: string;
  source?: string;
  cached?: boolean;
  updated_at?: string;
}

export interface ConversionResult {
  ok: true;
  amount: number;
  from: CurrencyCode;
  to: CurrencyCode;
  converted_amount: number;
  rate: number;
  pi_price_brl?: number | null;
  pi_price_usd?: number | null;
  pi_price_in_fiat: number;
  fiat_currency: "BRL" | "USD" | "EUR";
  source: string;
  cached: boolean;
  updated_at: string;
}

export function normalizeHandle(raw: unknown): string {
  return String(raw || "").trim().replace(/^@+/, "").toLowerCase().replace(/[^a-z0-9_.-]/g, "");
}

export function clampLimit(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(n), MAX_LIMIT);
}

export function clampOffset(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export function resolveApiBaseUrl(reqUrl: URL, forwardedHostHeader?: string | null): string {
  const forwardedHost = String(forwardedHostHeader || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const reqHost = reqUrl.hostname.toLowerCase();

  if (forwardedHost === "api.hokage22b.com" || reqHost === "api.hokage22b.com") {
    return "https://api.hokage22b.com";
  }
  if (reqHost.endsWith(".supabase.co")) {
    return `https://${reqUrl.host}/functions/v1/public-api`;
  }
  const idx = reqUrl.pathname.indexOf("/v1");
  const prefix = idx > 0 ? reqUrl.pathname.slice(0, idx) : "/functions/v1/public-api";
  if (reqUrl.origin && reqUrl.origin !== "null") {
    return `${reqUrl.origin}${prefix}`.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE;
}

/**
 * Normalizes public URLs to safe absolute HTTPS links.
 * Converts relative site asset paths (e.g. `assets/img/...`) into `https://hokage22b.com/...`.
 * Rejects unsafe schemes such as `javascript:`, `data:`, `vbscript:`, or non-Hokage `http://`.
 */
export function normalizePublicUrl(
  raw: unknown,
  opts: { allowRelativeSitePath?: boolean; maxLength?: number } = {},
): string | null {
  const allowRelative = opts.allowRelativeSitePath !== false;
  const maxLen = opts.maxLength ?? 500;
  const str = String(raw || "").trim();
  if (!str) return null;

  // Reject control chars or protocol-relative traps beyond standard host
  if (/[\u0000-\u001f\u007f]/.test(str)) return null;

  if (allowRelative && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(str) && !str.startsWith("//")) {
    const cleanRel = str.replace(/^\.\//, "").replace(/^\/+/, "");
    if (!cleanRel || cleanRel.includes("..")) return null;
    try {
      const resolved = new URL(`/${cleanRel}`, SITE_ORIGIN);
      return resolved.toString().slice(0, maxLen);
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(str);
    const hostLower = parsed.hostname.toLowerCase();
    if (parsed.protocol === "http:" && (hostLower === "hokage22b.com" || hostLower === "www.hokage22b.com")) {
      parsed.protocol = "https:";
      return parsed.toString().slice(0, maxLen);
    }
    if (parsed.protocol === "https:") {
      return parsed.toString().slice(0, maxLen);
    }
    return null;
  } catch {
    return null;
  }
}

export function isCommunityLink(rawUrl: unknown): boolean {
  const str = String(rawUrl || "").trim().toLowerCase();
  if (!str) return false;
  try {
    const parsed = new URL(str);
    const host = parsed.hostname.toLowerCase();
    return host === "chat.whatsapp.com" || host === "wa.me" || host.endsWith(".chat.whatsapp.com");
  } catch {
    return str.includes("chat.whatsapp.com");
  }
}

export function parseExcludeSocials(raw: string | null): Set<string> {
  const out = new Set<string>();
  if (!raw) return out;
  for (const token of raw.split(",")) {
    const clean = token.trim().toLowerCase();
    if (clean) out.add(clean);
  }
  return out;
}

export function parseBooleanParam(raw: string | null, defaultValue: boolean): boolean {
  if (raw == null || raw === "") return defaultValue;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
  return defaultValue;
}

export function decodeBase64DataImage(
  raw: unknown,
): { bytes: Uint8Array; contentType: "image/png" | "image/jpeg" | "image/webp" | "image/gif"; ext: string } | null {
  const str = String(raw || "").trim();
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(str);
  if (!match) return null;

  const mimeRaw = match[1].toLowerCase();
  const contentType = mimeRaw === "image/jpg" ? "image/jpeg" : (mimeRaw as "image/png" | "image/jpeg" | "image/webp" | "image/gif");
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : contentType === "image/gif" ? "gif" : "jpg";

  const cleanB64 = match[2].replace(/\s+/g, "");
  try {
    const bin = atob(cleanB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return { bytes, contentType, ext };
  } catch {
    return null;
  }
}

export function computeJourneyTier(row: Record<string, unknown>): JourneyTier {
  const uname = normalizeHandle(row.username);
  const isAmb = Boolean(row.is_ambassador) || Number(row.referral_qualified_count || 0) >= 5 || uname === "hokage22b";
  if (isAmb) return "hokage";

  const hasWallet = Boolean(row.wallet_address && String(row.wallet_address).startsWith("G"));
  const products = Array.isArray(row.products) ? row.products : [];
  const rep = Number(row.reputation_score || 0);
  if (hasWallet && (products.length > 0 || rep >= 70)) return "construtor";

  return "pioneiro";
}

function buildAvatarImageUrl(rawAvatar: unknown, username: string, apiBaseUrl: string): string | null {
  const str = String(rawAvatar || "").trim();
  if (!str) return null;
  if (/^data:image\//i.test(str)) {
    const base = apiBaseUrl.replace(/\/+$/, "");
    return `${base}/v1/passaportes/avatar?u=${encodeURIComponent(username)}`;
  }
  return normalizePublicUrl(str, { allowRelativeSitePath: true, maxLength: 600 });
}

export function projectPassport(
  row: Record<string, unknown>,
  opts: PassportProjectionOptions = {},
): ProjectedPassport {
  const username = normalizeHandle(row.username);
  const tier = computeJourneyTier(row);
  const includeAvatar = opts.includeAvatar !== false;
  const excludeSocials = opts.excludeSocials ?? new Set<string>();
  const excludeCommunity = opts.excludeCommunityLinks === true;
  const apiBaseUrl = opts.apiBaseUrl || DEFAULT_API_BASE;

  let rawProducts: unknown[] = [];
  if (Array.isArray(row.products)) {
    rawProducts = row.products;
  } else if (typeof row.products === "string") {
    try {
      const parsed = JSON.parse(row.products);
      if (Array.isArray(parsed)) rawProducts = parsed;
    } catch {
      /* ignore invalid JSON */
    }
  }

  const products: PassportProduct[] = [];
  for (const item of rawProducts.slice(0, 20)) {
    const p = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const rawPrice = p?.price_pi ?? p?.price ?? null;
    const normalizedLink = normalizePublicUrl(p?.link, { allowRelativeSitePath: true, maxLength: 300 });
    if (excludeCommunity && isCommunityLink(normalizedLink)) {
      continue;
    }
    const normalizedImg = normalizePublicUrl(p?.image_url, { allowRelativeSitePath: true, maxLength: 500 });
    products.push({
      title: String(p?.title || "").slice(0, 120),
      price: rawPrice != null ? String(rawPrice).slice(0, 40) : null,
      price_pi: rawPrice,
      price_fiat: p?.price_fiat ? String(p.price_fiat).slice(0, 40) : null,
      badge: p?.badge ? String(p.badge).slice(0, 40) : null,
      link: normalizedLink,
      cta: p?.cta ? String(p.cta).slice(0, 40) : null,
      description: p?.description ? String(p.description).slice(0, 300) : null,
      image_url: normalizedImg,
    });
  }

  const rawSocialLinks = Array.isArray(row.social_links)
    ? row.social_links
    : (row.checklist_state &&
        typeof row.checklist_state === "object" &&
        !Array.isArray(row.checklist_state) &&
        Array.isArray((row.checklist_state as Record<string, unknown>).social_links)
      ? ((row.checklist_state as Record<string, unknown>).social_links as unknown[])
      : []);

  let mapOfPiUrl: string | null = null;
  if (!excludeSocials.has("map_of_pi")) {
    for (const s of rawSocialLinks) {
      if (!s || typeof s !== "object") continue;
      const sObj = s as Record<string, unknown>;
      if (String(sObj.network || "").toLowerCase() === "map_of_pi" && typeof sObj.url === "string") {
        const safeMap = normalizePublicUrl(sObj.url, { allowRelativeSitePath: false, maxLength: 300 });
        if (safeMap) {
          mapOfPiUrl = safeMap;
          break;
        }
      }
    }
  }

  const rawWhatsapp = normalizePublicUrl(row.whatsapp_url, { allowRelativeSitePath: false, maxLength: 300 });
  const whatsappFiltered =
    excludeSocials.has("whatsapp") || (excludeCommunity && isCommunityLink(rawWhatsapp)) ? null : rawWhatsapp;

  const rawAvatar = typeof row.avatar_url === "string" && row.avatar_url.trim() ? row.avatar_url.trim() : null;
  const avatarImageUrl = buildAvatarImageUrl(rawAvatar, username, apiBaseUrl);

  return {
    username,
    handle: `@${username}`,
    profile_url: `${SITE_ORIGIN}/pioneiro?u=${encodeURIComponent(username)}`,
    journey_tier: tier,
    level_name:
      row.level_name ||
      (tier === "hokage" ? "Hokage · Construtor Líder" : tier === "construtor" ? "Pioneiro Construtor" : "Pioneiro"),
    reputation_score: Number(row.reputation_score || 50),
    bio: row.bio || null,
    avatar_url: includeAvatar ? rawAvatar : null,
    avatar_image_url: avatarImageUrl,
    wallet_address: typeof row.wallet_address === "string" && row.wallet_address.trim() ? row.wallet_address.trim() : null,
    map_of_pi_url: mapOfPiUrl,
    socials: {
      whatsapp_url: whatsappFiltered,
      youtube_url: excludeSocials.has("youtube") ? null : normalizePublicUrl(row.youtube_url, { allowRelativeSitePath: false, maxLength: 300 }),
      twitter_url: excludeSocials.has("twitter") ? null : normalizePublicUrl(row.twitter_url, { allowRelativeSitePath: false, maxLength: 300 }),
      instagram_url: excludeSocials.has("instagram") ? null : normalizePublicUrl(row.instagram_url, { allowRelativeSitePath: false, maxLength: 300 }),
    },
    products,
    auth_provider: row.auth_provider || "pi",
    is_pi_verified: row.is_pi_verified !== false,
    updated_at: row.updated_at || null,
  };
}

export function dedupePassports(items: ProjectedPassport[]): ProjectedPassport[] {
  const byUser = new Map<string, ProjectedPassport>();
  for (const item of items) {
    if (!item.username) continue;
    const prev = byUser.get(item.username);
    if (!prev) {
      byUser.set(item.username, item);
      continue;
    }
    const prevHasAvatar = Boolean(prev.avatar_url || prev.avatar_image_url);
    const currHasAvatar = Boolean(item.avatar_url || item.avatar_image_url);
    const prevScore = (prev.bio ? 2 : 0) + (prevHasAvatar ? 2 : 0) + (prev.products?.length ? 1 : 0);
    const currScore = (item.bio ? 2 : 0) + (currHasAvatar ? 2 : 0) + (item.products?.length ? 1 : 0);
    if (currScore > prevScore || (currScore === prevScore && String(item.updated_at || "") > String(prev.updated_at || ""))) {
      byUser.set(item.username, item);
    }
  }
  return Array.from(byUser.values());
}

export function projectVilaAd(row: Record<string, unknown>) {
  const authorClean = normalizeHandle(row.pioneer_username || "pioneiro");
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category || "geral",
    plan_tier: row.plan_tier || "bronze",
    location: row.location ? String(row.location).slice(0, 60) : null,
    country_code: row.country_code || "GLOBAL",
    payment_modes: row.payment_modes || "pi",
    item_price: row.item_price || null,
    item_currency: row.item_currency || "PI",
    link_url: normalizePublicUrl(row.link_url, { allowRelativeSitePath: true, maxLength: 500 }),
    image_url: normalizePublicUrl(row.image_url, { allowRelativeSitePath: true, maxLength: 500 }),
    author: {
      handle: `@${authorClean}`,
      name: row.pioneer_name || authorClean,
      passport_url: `${SITE_ORIGIN}/pioneiro?u=${encodeURIComponent(authorClean)}`,
    },
    created_at: row.created_at,
  };
}

/**
 * Validates a Pi/Stellar Ed25519 StrKey public address (`G...`) via Base32 + CRC16-XModem.
 * Never returns or retains a secret key (`S...`).
 */
export function validatePiPublicAddress(rawAddress: unknown): WalletValidationResult {
  const addr = String(rawAddress || "").trim().toUpperCase();
  if (!addr) {
    return { valid: false, is_secret_key: false, error_code: "INVALID_LENGTH", reason: "Endereço vazio.", address: "" };
  }
  if (addr.startsWith("S")) {
    return {
      valid: false,
      is_secret_key: true,
      error_code: "SECRET_KEY_DETECTED",
      reason: "ALERTA: esta é uma chave SECRETA (S...). Nunca compartilhe.",
      address: "",
    };
  }
  if (!addr.startsWith("G")) {
    return {
      valid: false,
      is_secret_key: false,
      error_code: "INVALID_PREFIX",
      reason: "Prefixo inválido. Chaves públicas Pi começam com a letra G.",
      address: addr,
    };
  }
  if (addr.length !== 56) {
    return {
      valid: false,
      is_secret_key: false,
      error_code: "INVALID_LENGTH",
      reason: "Comprimento inválido. Chaves públicas Pi têm exatamente 56 caracteres.",
      address: addr,
    };
  }
  if (!/^G[A-Z2-7]{55}$/.test(addr)) {
    return {
      valid: false,
      is_secret_key: false,
      error_code: "INVALID_CHECKSUM",
      reason: "Caractere Base32 inválido na chave pública.",
      address: addr,
    };
  }

  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < addr.length; i++) {
    const idx = alphabet.indexOf(addr[i]);
    if (idx === -1) {
      return {
        valid: false,
        is_secret_key: false,
        error_code: "INVALID_CHECKSUM",
        reason: "Caractere Base32 inválido.",
        address: addr,
      };
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  if (bytes.length !== 35) {
    return {
      valid: false,
      is_secret_key: false,
      error_code: "INVALID_LENGTH",
      reason: "Comprimento binário inválido.",
      address: addr,
    };
  }

  let crc = 0x0000;
  for (let i = 0; i < 33; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  const expectedLow = crc & 0xff;
  const expectedHigh = (crc >>> 8) & 0xff;
  if (bytes[33] !== expectedLow || bytes[34] !== expectedHigh) {
    return {
      valid: false,
      is_secret_key: false,
      error_code: "INVALID_CHECKSUM",
      reason: "Checksum CRC16 inválido (possível erro de digitação).",
      address: addr,
    };
  }

  return {
    valid: true,
    is_secret_key: false,
    error_code: "OK",
    reason: "Chave pública Pi válida (Base32 + CRC16 OK).",
    address: addr,
  };
}

export function normalizeCurrencyCode(raw: unknown): CurrencyCode | null {
  const code = String(raw || "").trim().toUpperCase();
  if (code === "PI" || code === "BRL" || code === "USD" || code === "EUR") {
    return code;
  }
  return null;
}

export function convertPiAmount(
  amountRaw: unknown,
  fromRaw: unknown,
  toRaw: unknown,
  priceData: PiPriceData,
): ConversionResult | { ok: false; code: string; error: string } {
  const amount = Number(amountRaw);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000) {
    return { ok: false, code: "INVALID_AMOUNT", error: "Informe um valor numérico válido (>= 0)." };
  }
  const from = normalizeCurrencyCode(fromRaw || "PI");
  const to = normalizeCurrencyCode(toRaw || "BRL");
  if (!from || !to) {
    return { ok: false, code: "UNSUPPORTED_CURRENCY", error: "Moedas suportadas: PI, BRL, USD, EUR." };
  }
  if (from === to) {
    return {
      ok: true,
      amount,
      from,
      to,
      converted_amount: Number(amount.toFixed(from === "PI" ? 6 : 2)),
      rate: 1,
      pi_price_brl: from === "BRL" && typeof priceData.price === "number" ? priceData.price : null,
      pi_price_usd: typeof priceData.price_usd === "number" ? priceData.price_usd : null,
      pi_price_in_fiat: typeof priceData.price === "number" ? priceData.price : 0,
      fiat_currency: (from === "PI" ? "BRL" : from) as "BRL" | "USD" | "EUR",
      source: priceData.source || "cache",
      cached: Boolean(priceData.cached),
      updated_at: priceData.updated_at || new Date().toISOString(),
    };
  }
  if (from !== "PI" && to !== "PI") {
    return {
      ok: false,
      code: "PAIR_REQUIRES_PI",
      error: "A conversão direta suporta pares entre PI e BRL, USD ou EUR.",
    };
  }

  const piPrice = Number(priceData.price);
  if (!Number.isFinite(piPrice) || piPrice <= 0) {
    return {
      ok: false,
      code: "PRICE_UNAVAILABLE",
      error: "Cotação em tempo real indisponível no momento. Tente novamente em instantes.",
    };
  }

  const fiatCurrency = (from === "PI" ? to : from) as "BRL" | "USD" | "EUR";
  const rate = from === "PI" ? piPrice : 1 / piPrice;
  const convertedRaw = amount * rate;
  const precision = to === "PI" ? 6 : 2;
  const converted_amount = Number(convertedRaw.toFixed(precision));

  return {
    ok: true,
    amount,
    from,
    to,
    converted_amount,
    rate: Number(rate.toFixed(8)),
    pi_price_brl: fiatCurrency === "BRL" ? piPrice : null,
    pi_price_usd: typeof priceData.price_usd === "number" ? priceData.price_usd : null,
    pi_price_in_fiat: piPrice,
    fiat_currency: fiatCurrency,
    source: priceData.source || "coingecko",
    cached: Boolean(priceData.cached),
    updated_at: priceData.updated_at || new Date().toISOString(),
  };
}

export function escapeXml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/[\u0000-\u001f\u007f]/g, "");
}

export function buildBadgeSvg(opts: {
  handle: string;
  tier: JourneyTier;
  isFounder?: boolean;
  theme?: "dark" | "light";
  label?: string;
}): string {
  const cleanHandle = escapeXml(`@${normalizeHandle(opts.handle) || "pioneiro"}`);
  const isLight = opts.theme === "light";
  let roleLabel = opts.label || "Pioneiro";
  let accent = "#8b5cf6";

  if (!opts.label) {
    if (opts.isFounder) {
      roleLabel = "Fundador Oficial";
      accent = "#f59e0b";
    } else if (opts.tier === "hokage") {
      roleLabel = "Hokage";
      accent = "#f59e0b";
    } else if (opts.tier === "construtor") {
      roleLabel = "Construtor";
      accent = "#10b981";
    }
  } else if (opts.tier === "hokage" || opts.isFounder) {
    accent = "#f59e0b";
  } else if (opts.tier === "construtor") {
    accent = "#10b981";
  }

  const safeRole = escapeXml(roleLabel);
  const leftText = `HOKAGE22B ${cleanHandle}`;
  const leftWidth = Math.max(122, Math.round(leftText.length * 6.8 + 28));
  const rightWidth = Math.max(82, Math.round(roleLabel.length * 6.8 + 20));
  const totalWidth = leftWidth + rightWidth;

  const leftBg = isLight ? "#f8fafc" : "#12131c";
  const leftFg = isLight ? "#0f172a" : "#f8fafc";
  const borderCol = isLight ? "#cbd5e1" : "#2d3047";
  const rightFg = accent === "#f59e0b" || accent === "#10b981" ? "#0b0c12" : "#ffffff";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="24" role="img" aria-label="${escapeXml(leftText)}: ${safeRole}">
  <title>${escapeXml(leftText)} · ${safeRole}</title>
  <rect x="0.5" y="0.5" width="${totalWidth - 1}" height="23" rx="6" fill="${leftBg}" stroke="${borderCol}"/>
  <clipPath id="r"><rect width="${totalWidth}" height="24" rx="6" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="24" fill="${leftBg}"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="24" fill="${accent}"/>
    <circle cx="13" cy="12" r="4" fill="#f59e0b"/>
  </g>
  <g font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif" font-size="11" font-weight="700" text-rendering="geometricPrecision">
    <text x="23" y="16" fill="${leftFg}">${escapeXml(leftText)}</text>
    <text x="${leftWidth + rightWidth / 2}" y="16" fill="${rightFg}" text-anchor="middle">${safeRole}</text>
  </g>
</svg>`;
}

export async function computeEtag(payload: string | Uint8Array): Promise<string> {
  const bytes = typeof payload === "string" ? new TextEncoder().encode(payload) : payload;
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  const hashHex = Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `W/"${hashHex}"`;
}

export function matchesIfNoneMatch(ifNoneMatchHeader: string | null, etag: string): boolean {
  if (!ifNoneMatchHeader) return false;
  const trimmed = ifNoneMatchHeader.trim();
  if (trimmed === "*") return true;
  const target = etag.replace(/^W\//, "");
  return trimmed
    .split(",")
    .map((part) => part.trim())
    .some((candidate) => candidate === etag || candidate.replace(/^W\//, "") === target);
}

export function buildOpenApiSpec(apiBaseUrl = DEFAULT_API_BASE): Record<string, unknown> {
  const cleanBase = apiBaseUrl.replace(/\/+$/, "");
  return {
    openapi: "3.1.0",
    info: {
      title: "HOKAGE22B Public API",
      version: "1.1.0",
      description:
        "API pública oficial do ecossistema HOKAGE22B (Pi Network Web3 Portal): Passaportes de Pioneiros, Vitrine da Vila, Validador Anti-Golpe, Conversor Pi e Badge SVG dinâmico.",
      contact: {
        name: "HOKAGE22B",
        url: `${SITE_ORIGIN}/construir`,
      },
    },
    servers: [
      { url: cleanBase, description: "Supabase Edge Function (Public API)" },
      { url: "https://api.hokage22b.com", description: "Domínio personalizado opcional (via Cloudflare Workers)" },
    ],
    paths: {
      "/v1/health": {
        get: {
          summary: "Healthcheck e descoberta de endpoints",
          responses: { "200": { description: "Serviço online e lista de endpoints v1" } },
        },
      },
      "/v1/passaportes": {
        get: {
          summary: "Buscar um Passaporte por @usuario ou listar Pioneiros",
          parameters: [
            { name: "u", in: "query", schema: { type: "string" }, description: "Handle do Pioneiro (ex: hokage22b)" },
            { name: "tier", in: "query", schema: { type: "string", enum: ["hokage", "construtor", "pioneiro"] } },
            { name: "include_avatar", in: "query", schema: { type: "boolean", default: true }, description: "Use false para omitir Base64 e receber JSON enxuto (~2 KB)" },
            { name: "exclude_socials", in: "query", schema: { type: "string" }, description: "Lista separada por vírgula (ex: whatsapp,twitter)" },
            { name: "exclude_community_links", in: "query", schema: { type: "boolean", default: false }, description: "Remove links chat.whatsapp.com da vitrine e redes" },
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 20 } },
            { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
          ],
          responses: {
            "200": { description: "Passaporte único (quando ?u= informado) ou lista paginada" },
            "304": { description: "Not Modified quando ETag coincide com If-None-Match" },
            "404": { description: "Passaporte não encontrado" },
          },
        },
      },
      "/v1/passaportes/avatar": {
        get: {
          summary: "Retorna a imagem binária do avatar (cacheável) ou redireciona para URL pública",
          parameters: [{ name: "u", in: "query", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Imagem binária PNG/JPEG/WebP com Cache-Control longo" },
            "302": { description: "Redirecionamento para avatar HTTPS externo" },
            "404": { description: "Avatar não encontrado" },
          },
        },
      },
      "/v1/monte-hokage": {
        get: {
          summary: "Lista Embaixadores e Construtores Líderes",
          responses: { "200": { description: "Lista de membros do Monte Hokage" } },
        },
      },
      "/v1/vila": {
        get: {
          summary: "Lista anúncios aprovados na Vitrine da Vila",
          parameters: [
            { name: "category", in: "query", schema: { type: "string" } },
            { name: "country", in: "query", schema: { type: "string" } },
            { name: "q", in: "query", schema: { type: "string" } },
            { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
            { name: "offset", in: "query", schema: { type: "integer", default: 0 } },
          ],
          responses: { "200": { description: "Anúncios com URLs absolutas e autor" } },
        },
      },
      "/v1/stats": {
        get: {
          summary: "Estatísticas agregadas do ecossistema",
          responses: { "200": { description: "Contadores públicos" } },
        },
      },
      "/v1/tools/validate-wallet": {
        post: {
          summary: "Valida chave pública Pi (Base32 + CRC16) de forma segura via body JSON",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["address"],
                  properties: { address: { type: "string", example: "G..." } },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Resultado estruturado com valid, is_secret_key e error_code",
            },
          },
        },
        get: {
          deprecated: true,
          summary: "Valida chave pública via query string (legado — prefira POST para não expor chaves S... em logs)",
          parameters: [{ name: "address", in: "query", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Resultado com deprecation_warning recomendando POST" } },
        },
      },
      "/v1/tools/pi-price": {
        get: {
          summary: "Cotação atual da Pi em BRL, USD ou EUR (cache 5 min)",
          parameters: [{ name: "currency", in: "query", schema: { type: "string", enum: ["brl", "usd", "eur"], default: "brl" } }],
          responses: { "200": { description: "Preço atual, fonte e timestamp" } },
        },
      },
      "/v1/tools/convert": {
        get: {
          summary: "Conversor instantâneo entre PI e BRL, USD ou EUR",
          parameters: [
            { name: "amount", in: "query", required: true, schema: { type: "number", example: 7.5 } },
            { name: "from", in: "query", schema: { type: "string", enum: ["PI", "BRL", "USD", "EUR"], default: "PI" } },
            { name: "to", in: "query", schema: { type: "string", enum: ["PI", "BRL", "USD", "EUR"], default: "BRL" } },
          ],
          responses: {
            "200": { description: "Valor convertido e taxa utilizada" },
            "400": { description: "Parâmetros inválidos" },
          },
        },
      },
      "/v1/badge": {
        get: {
          summary: "Gera selo SVG dinâmico do Pioneiro pronto para README ou sites",
          parameters: [
            { name: "u", in: "query", required: true, schema: { type: "string" } },
            { name: "theme", in: "query", schema: { type: "string", enum: ["dark", "light"], default: "dark" } },
          ],
          responses: {
            "200": { description: "Imagem SVG (image/svg+xml)" },
          },
        },
      },
      "/v1/openapi.json": {
        get: {
          summary: "Especificação OpenAPI 3.1.0 completa em JSON",
          responses: { "200": { description: "Documento OpenAPI 3.1.0" } },
        },
      },
    },
  };
}
