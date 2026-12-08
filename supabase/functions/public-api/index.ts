// ============================================================
// HOKAGE22B.COM — Public Open API (v1)
// Camada pública com retrocompatibilidade estrita v1 para Pioneiros & Devs
// - CORS aberto (*) para consumo em sites, bots, SDKs e widgets
// - Cache de borda + ETag/304 para economia de banda no plano gratuito
// - Allowlist estrita de campos (nunca expõe uid, e-mail, IP ou denúncias)
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  API_VERSION,
  PUBLIC_CORS_HEADERS,
  buildBadgeSvg,
  buildOpenApiSpec,
  clampLimit,
  clampOffset,
  computeEtag,
  computeJourneyTier,
  convertPiAmount,
  decodeBase64DataImage,
  dedupePassports,
  matchesIfNoneMatch,
  normalizeCurrencyCode,
  normalizeHandle,
  normalizePublicUrl,
  parseBooleanParam,
  parseExcludeSocials,
  projectPassport,
  projectVilaAd,
  resolveApiBaseUrl,
  validatePiPublicAddress,
} from "./core.ts";

// Cache em memória por moeda para cotação (protege contra rate limit e falhas temporárias)
const priceCache = new Map<string, { data: Record<string, unknown>; expiresAt: number }>();

async function fetchPiPriceWithFallback(currency: string): Promise<Record<string, unknown> | null> {
  try {
    const cgRes = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=${encodeURIComponent(currency)},usd&include_24hr_change=true`,
      { headers: { Accept: "application/json" } },
    );
    if (cgRes.ok) {
      const cgJson = await cgRes.json();
      const piData = cgJson?.["pi-network"] || {};
      if (piData[currency] != null || piData.usd != null) {
        return {
          asset: "PI",
          currency: currency.toUpperCase(),
          price: piData[currency] ?? null,
          price_usd: piData.usd ?? null,
          change_24h: piData[`${currency}_24h_change`] ?? piData.usd_24h_change ?? null,
          source: "coingecko",
          updated_at: new Date().toISOString(),
        };
      }
    }
  } catch (_) {
    /* fallback below */
  }

  try {
    const okxRes = await fetch("https://www.okx.com/api/v5/market/ticker?instId=PI-USDT", {
      headers: { Accept: "application/json" },
    });
    if (okxRes.ok) {
      const okxJson = await okxRes.json();
      const tick = Array.isArray(okxJson?.data) ? okxJson.data[0] : null;
      const usdPrice = Number(tick?.last || 0);
      if (usdPrice > 0) {
        const open24 = Number(tick?.open24h || 0);
        const chg24 = open24 > 0 ? Number((((usdPrice - open24) / open24) * 100).toFixed(2)) : null;
        let targetPrice: number | null = usdPrice;
        if (currency !== "usd") {
          try {
            const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", {
              headers: { Accept: "application/json" },
            });
            if (fxRes.ok) {
              const fxJson = await fxRes.json();
              const rate = Number(fxJson?.rates?.[currency.toUpperCase()] || 0);
              targetPrice = rate > 0 ? Number((usdPrice * rate).toFixed(4)) : null;
            }
          } catch (_) {
            targetPrice = null;
          }
        }
        return {
          asset: "PI",
          currency: currency.toUpperCase(),
          price: targetPrice,
          price_usd: usdPrice,
          change_24h: chg24,
          source: "okx",
          updated_at: new Date().toISOString(),
        };
      }
    }
  } catch (_) {
    /* ignore */
  }

  return null;
}

async function getPiPriceCached(currencyLower: string): Promise<{ data: Record<string, unknown>; cached: boolean; stale: boolean } | null> {
  const now = Date.now();
  const cached = priceCache.get(currencyLower);
  if (cached && now < cached.expiresAt) {
    return { data: cached.data, cached: true, stale: false };
  }

  const fresh = await fetchPiPriceWithFallback(currencyLower);
  if (fresh) {
    priceCache.set(currencyLower, { data: fresh, expiresAt: now + 5 * 60_000 });
    return { data: fresh, cached: false, stale: false };
  }

  if (cached) {
    return { data: cached.data, cached: true, stale: true };
  }

  return null;
}

async function respondWithCache(
  req: Request,
  payload: string | Uint8Array,
  contentType: string,
  status: number,
  cacheControl: string,
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    ...PUBLIC_CORS_HEADERS,
    "Access-Control-Expose-Headers": "ETag",
    "Content-Type": contentType,
    "X-Hokage-API-Version": API_VERSION,
    "Cache-Control": cacheControl,
    ...extraHeaders,
  };

  const isCacheableGet = req.method === "GET" && status === 200 && cacheControl !== "no-store";
  if (isCacheableGet) {
    const etag = await computeEtag(payload);
    headers["ETag"] = etag;
    if (matchesIfNoneMatch(req.headers.get("if-none-match"), etag)) {
      return new Response(null, { status: 304, headers });
    }
  }

  return new Response(payload as BodyInit, { status, headers });
}

async function jsonOut(req: Request, body: unknown, status = 200, cacheSeconds = 60): Promise<Response> {
  const cacheControl =
    cacheSeconds > 0
      ? `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}, stale-while-revalidate=300`
      : "no-store";
  return await respondWithCache(req, JSON.stringify(body), "application/json; charset=utf-8", status, cacheControl);
}

async function ok(req: Request, code: string, data: Record<string, unknown>, cacheSeconds = 60): Promise<Response> {
  return await jsonOut(req, { ok: true, api_version: API_VERSION, code, data }, 200, cacheSeconds);
}

async function err(req: Request, code: string, message: string, status = 400): Promise<Response> {
  return await jsonOut(req, { ok: false, api_version: API_VERSION, code, error: message }, status, 0);
}

function resolveRoute(url: URL): string {
  const queryRoute = url.searchParams.get("route");
  if (queryRoute) {
    return "/" + queryRoute.replace(/^\/+/, "").replace(/^v1\/+/, "");
  }
  const path = url.pathname
    .replace(/^\/functions\/v1\/public-api/, "")
    .replace(/^\/public-api/, "")
    .replace(/^\/v1/, "");
  return path || "/";
}

const PUBLIC_PIONEER_SELECT =
  "username, bio, avatar_url, wallet_address, whatsapp_url, youtube_url, twitter_url, instagram_url, checklist_state, products, reputation_score, level_name, is_ambassador, referral_qualified_count, auth_provider, is_pi_verified, updated_at";

const PUBLIC_VILA_SELECT =
  "id, title, description, category, plan_tier, location, country_code, payment_modes, item_price, item_currency, link_url, image_url, pioneer_username, pioneer_name, created_at";

const PUBLIC_VILA_LEGACY_SELECT =
  "id, title, description, category, plan_tier, location, country_code, payment_modes, link_url, image_url, pioneer_username, pioneer_name, created_at";

function getSupabaseClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey);
}

async function handleValidateWallet(req: Request, url: URL): Promise<Response> {
  let rawAddress = "";
  let isLegacyGet = false;

  if (req.method === "POST") {
    const rawBody = await req.text();
    if (rawBody.length > 4096) {
      return await err(req, "PAYLOAD_TOO_LARGE", "Payload excede o limite permitido.", 413);
    }
    try {
      const parsed = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
      rawAddress = typeof parsed?.address === "string" ? parsed.address : String(parsed?.address || "");
    } catch {
      return await err(req, "INVALID_JSON", "Corpo JSON inválido.", 400);
    }
  } else {
    isLegacyGet = true;
    rawAddress = url.searchParams.get("address") || "";
  }

  const result = validatePiPublicAddress(rawAddress);
  const payload: Record<string, unknown> = { ...result };
  if (isLegacyGet) {
    payload.deprecation_warning =
      'Prefira POST /v1/tools/validate-wallet com body JSON {"address": "..."} para evitar exposição de chaves S... em logs.';
  }

  return await ok(req, "WALLET_VALIDATION", payload, 0);
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: PUBLIC_CORS_HEADERS });
  }

  const url = new URL(req.url);
  const route = resolveRoute(url).replace(/\/+$/, "") || "/";

  if (req.method === "POST" && route !== "/tools/validate-wallet") {
    return await err(
      req,
      "METHOD_NOT_ALLOWED",
      "POST é aceito apenas em /v1/tools/validate-wallet. Demais rotas aceitam GET.",
      405,
    );
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return await err(req, "METHOD_NOT_ALLOWED", "Método HTTP não suportado na API pública HOKAGE22B.", 405);
  }

  try {
    const apiBaseUrl = resolveApiBaseUrl(url, req.headers.get("x-forwarded-host"));

    // 0. Índice da API & OpenAPI 3.1
    if (route === "/" || route === "/health") {
      return await ok(
        req,
        "API_READY",
        {
          service: "HOKAGE22B Public API",
          tagline: "Seja pioneiro. Torne-se Hokage.",
          endpoints: [
            "GET /v1/passaportes",
            "GET /v1/passaportes?u=hokage22b",
            "GET /v1/passaportes?u=hokage22b&include_avatar=false",
            "GET /v1/passaportes/avatar?u=hokage22b",
            "GET /v1/monte-hokage",
            "GET /v1/vila?country=BR&category=servico&payment=pi",
            "POST /v1/tools/validate-wallet",
            "GET /v1/tools/validate-wallet?address=G...",
            "GET /v1/tools/pi-price?currency=BRL",
            "GET /v1/tools/convert?amount=7.5&from=PI&to=BRL",
            "GET /v1/badge?u=hokage22b&theme=dark",
            "GET /v1/openapi.json",
            "GET /v1/stats",
          ],
          docs_url: "https://hokage22b.com/construir",
        },
        300,
      );
    }

    if (route === "/openapi.json") {
      const spec = buildOpenApiSpec(apiBaseUrl);
      return await respondWithCache(
        req,
        JSON.stringify(spec, null, 2),
        "application/json; charset=utf-8",
        200,
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      );
    }

    // 1. Ferramenta Stateless: Validador de Chave Pública Pi (POST preferencial + GET legado)
    if (route === "/tools/validate-wallet") {
      return await handleValidateWallet(req, url);
    }

    // 2. Ferramenta Stateless: Cotação Pi Normalizada (cache 5 min por moeda + fallback OKX)
    if (route === "/tools/pi-price") {
      const currency =
        String(url.searchParams.get("currency") || "BRL").trim().toLowerCase().replace(/[^a-z]/g, "") || "brl";
      const result = await getPiPriceCached(currency);
      if (!result) {
        return await err(req, "PRICE_UPSTREAM_UNAVAILABLE", "Fonte de cotação temporariamente indisponível.", 502);
      }
      const cacheSecs = result.stale ? 30 : 60;
      const body: Record<string, unknown> = { ...result.data, cached: result.cached };
      if (result.stale) body.stale = true;
      return await ok(req, "PI_PRICE", body, cacheSecs);
    }

    // 2b. Conversor instantâneo PI <-> BRL|USD|EUR
    if (route === "/tools/convert") {
      const amountParam = url.searchParams.get("amount");
      if (amountParam == null || amountParam.trim() === "") {
        return await err(req, "INVALID_AMOUNT", "Informe o parâmetro numérico 'amount'.", 400);
      }
      const fromNorm = normalizeCurrencyCode(url.searchParams.get("from") || "PI");
      const toNorm = normalizeCurrencyCode(url.searchParams.get("to") || "BRL");
      if (!fromNorm || !toNorm) {
        return await err(req, "UNSUPPORTED_CURRENCY", "Moedas suportadas: PI, BRL, USD, EUR.", 400);
      }

      let priceData: Record<string, unknown> = {};
      if (fromNorm !== toNorm && (fromNorm === "PI" || toNorm === "PI")) {
        const fiatLower = (fromNorm === "PI" ? toNorm : fromNorm).toLowerCase();
        const cached = await getPiPriceCached(fiatLower);
        if (!cached) {
          return await err(req, "PRICE_UPSTREAM_UNAVAILABLE", "Fonte de cotação temporariamente indisponível.", 502);
        }
        priceData = { ...cached.data, cached: cached.cached };
      }

      const conv = convertPiAmount(amountParam, fromNorm, toNorm, priceData);
      if (!conv.ok) {
        return await err(req, conv.code, conv.error, 400);
      }
      return await ok(req, "CONVERSION_OK", conv as unknown as Record<string, unknown>, 60);
    }

    // Conexão Supabase para endpoints com leitura em banco
    const supabase = getSupabaseClient();
    if (!supabase) {
      return await err(req, "SERVER_MISCONFIGURED", "Ambiente Supabase não configurado.", 500);
    }

    // 3a. Avatar binário otimizado e cacheável
    if (route === "/passaportes/avatar") {
      const rawU = url.searchParams.get("u") ?? url.searchParams.get("username");
      const cleanU = normalizeHandle(rawU);
      if (!cleanU || !/^[a-z0-9_.-]{2,32}$/.test(cleanU)) {
        return await err(req, "INVALID_USERNAME", "Informe um parâmetro ?u=username válido.", 400);
      }

      const escapedU = cleanU.replace(/[\\%_]/g, "\\$&");
      const { data, error } = await supabase
        .from("pioneiros")
        .select("username, avatar_url, updated_at")
        .or(`username.ilike.${escapedU},username.ilike.@${escapedU}`)
        .order("updated_at", { ascending: false })
        .limit(5);

      if (error) throw error;

      const row = (data || []).find((r) => typeof r.avatar_url === "string" && r.avatar_url.trim().length > 0);
      if (!row || !row.avatar_url) {
        return await err(req, "AVATAR_NOT_FOUND", `Avatar de @${cleanU} não encontrado.`, 404);
      }

      const decoded = decodeBase64DataImage(row.avatar_url);
      if (decoded) {
        return await respondWithCache(
          req,
          decoded.bytes,
          decoded.contentType,
          200,
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          { "X-Content-Type-Options": "nosniff" },
        );
      }

      const externalUrl = normalizePublicUrl(row.avatar_url, { allowRelativeSitePath: true, maxLength: 600 });
      if (externalUrl) {
        return new Response(null, {
          status: 302,
          headers: {
            ...PUBLIC_CORS_HEADERS,
            Location: externalUrl,
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
            "X-Hokage-API-Version": API_VERSION,
          },
        });
      }

      return await err(req, "AVATAR_NOT_FOUND", `Avatar de @${cleanU} indisponível.`, 404);
    }

    // 3b. Badge SVG Dinâmico anti-XSS
    if (route === "/badge") {
      const rawU = url.searchParams.get("u") ?? url.searchParams.get("username");
      const cleanU = rawU ? normalizeHandle(rawU) : "pioneiro";
      if (rawU && !/^[a-z0-9_.-]{2,32}$/.test(cleanU)) {
        return await err(req, "INVALID_USERNAME", "Identificador @username inválido.", 400);
      }
      const theme = String(url.searchParams.get("theme") || "dark").toLowerCase() === "light" ? "light" : "dark";
      const customLabel = url.searchParams.get("label")?.slice(0, 28);

      let tier: "hokage" | "construtor" | "pioneiro" = "pioneiro";
      let isFounder = cleanU === "hokage22b";

      if (rawU) {
        const escapedU = cleanU.replace(/[\\%_]/g, "\\$&");
        const { data, error } = await supabase
          .from("pioneiros")
          .select("username, is_ambassador, referral_qualified_count, wallet_address, products, reputation_score")
          .or(`username.ilike.${escapedU},username.ilike.@${escapedU}`)
          .order("reputation_score", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          tier = computeJourneyTier(data);
          isFounder = normalizeHandle(data.username) === "hokage22b";
        }
      }

      const svg = buildBadgeSvg({
        handle: cleanU,
        tier,
        isFounder,
        theme,
        label: customLabel,
      });

      return await respondWithCache(
        req,
        svg,
        "image/svg+xml; charset=utf-8",
        200,
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        { "X-Content-Type-Options": "nosniff" },
      );
    }

    // 3c. Passaporte(s) do Pioneiro
    if (route === "/passaportes") {
      const includeAvatar = parseBooleanParam(url.searchParams.get("include_avatar"), true);
      const excludeSocials = parseExcludeSocials(url.searchParams.get("exclude_socials"));
      const excludeCommunityLinks = parseBooleanParam(url.searchParams.get("exclude_community_links"), false);
      const projOpts = { includeAvatar, apiBaseUrl, excludeSocials, excludeCommunityLinks };

      const rawU = url.searchParams.get("u") ?? url.searchParams.get("username");
      if (rawU !== null && rawU.trim() !== "") {
        const cleanU = normalizeHandle(rawU);
        if (!/^[a-z0-9_.-]{2,32}$/.test(cleanU)) {
          return await err(
            req,
            "INVALID_USERNAME",
            "Identificador @username inválido. Use apenas letras, números e underline (2 a 32 caracteres).",
            400,
          );
        }
        const escapedU = cleanU.replace(/[\\%_]/g, "\\$&");
        const { data, error } = await supabase
          .from("pioneiros")
          .select(PUBLIC_PIONEER_SELECT)
          .or(`username.ilike.${escapedU},username.ilike.@${escapedU}`)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        if (!data) return await err(req, "PASSPORT_NOT_FOUND", `Passaporte @${cleanU} não encontrado.`, 404);
        return await ok(req, "PASSPORT_DETAIL", { passport: projectPassport(data, projOpts) }, 60);
      }

      const limit = clampLimit(url.searchParams.get("limit"));
      const offset = clampOffset(url.searchParams.get("offset"));
      const tierFilter = String(url.searchParams.get("tier") || "").trim().toLowerCase();
      const hasMapOfPi = url.searchParams.get("has_map_of_pi") === "1";

      const { data, error } = await supabase
        .from("pioneiros")
        .select(PUBLIC_PIONEER_SELECT)
        .order("reputation_score", { ascending: false })
        .limit(500);

      if (error) throw error;

      let deduped = dedupePassports((data || []).map((row) => projectPassport(row, projOpts)));
      if (tierFilter === "hokage" || tierFilter === "construtor" || tierFilter === "pioneiro") {
        deduped = deduped.filter((item) => item.journey_tier === tierFilter);
      }
      if (hasMapOfPi) {
        deduped = deduped.filter((item) => Boolean(item.map_of_pi_url));
      }
      const items = deduped.slice(offset, offset + limit);

      return await ok(
        req,
        "PASSPORT_LIST",
        {
          items,
          meta: { count: items.length, total: deduped.length, limit, offset },
        },
        60,
      );
    }

    // 4. Monte Hokage (Líderes por Mérito)
    if (route === "/monte-hokage") {
      const limit = clampLimit(url.searchParams.get("limit"));
      const includeAvatar = parseBooleanParam(url.searchParams.get("include_avatar"), true);
      const projOpts = { includeAvatar, apiBaseUrl };

      const { data, error } = await supabase
        .from("pioneiros")
        .select(PUBLIC_PIONEER_SELECT)
        .or("is_ambassador.eq.true,referral_qualified_count.gte.5,username.ilike.hokage22b,username.ilike.@hokage22b")
        .order("reputation_score", { ascending: false })
        .limit(limit * 4);

      if (error) throw error;
      const leaders = dedupePassports((data || []).map((row) => projectPassport(row, projOpts))).slice(0, limit);
      return await ok(
        req,
        "MONTE_HOKAGE",
        {
          title: "O Monte Hokage",
          subtitle: "Líderes e construtores reconhecidos por contribuição real.",
          leaders,
          meta: { count: leaders.length },
        },
        120,
      );
    }

    // 5. A Vila · Central P2P
    if (route === "/vila") {
      const limit = clampLimit(url.searchParams.get("limit"));
      const offset = clampOffset(url.searchParams.get("offset"));
      const country = String(url.searchParams.get("country") || "").trim().toUpperCase();
      const category = String(url.searchParams.get("category") || "").trim().toLowerCase();
      const payment = String(url.searchParams.get("payment") || "").trim().toLowerCase();
      const plan = String(url.searchParams.get("plan") || "").trim().toLowerCase();
      const searchQ = String(url.searchParams.get("q") || "").trim().toLowerCase();

      const buildVilaQuery = (selectCols: string) => {
        let q = supabase
          .from("anuncios")
          .select(selectCols)
          .eq("status", "ativo")
          .order("created_at", { ascending: false })
          .range(offset, offset + limit - 1);
        if (country && country !== "ALL") q = q.eq("country_code", country);
        if (category && category !== "all") q = q.eq("category", category);
        if (payment) q = q.eq("payment_modes", payment);
        if (plan) q = q.eq("plan_tier", plan);
        return q;
      };

      let { data, error } = await buildVilaQuery(PUBLIC_VILA_SELECT);
      if (error && /item_price|item_currency|42703|column/i.test(String(error.message || error.code || ""))) {
        const retry = await buildVilaQuery(PUBLIC_VILA_LEGACY_SELECT);
        data = retry.data;
        error = retry.error;
      }
      if (error) throw error;

      let items = (data || []).map(projectVilaAd);
      if (searchQ) {
        items = items.filter(
          (item) =>
            String(item.title || "").toLowerCase().includes(searchQ) ||
            String(item.description || "").toLowerCase().includes(searchQ),
        );
      }

      return await ok(
        req,
        "VILA_FEED",
        {
          items,
          meta: { count: items.length, limit, offset },
        },
        60,
      );
    }

    // 6. Estatísticas Públicas Agregadas
    if (route === "/stats") {
      const [{ data: passRows }, { count: vilaActiveCount }] = await Promise.all([
        supabase.from("pioneiros").select("username, is_ambassador, referral_qualified_count"),
        supabase.from("anuncios").select("id", { count: "exact", head: true }).eq("status", "ativo"),
      ]);

      const uniqueUsers = new Map<string, boolean>();
      for (const r of passRows || []) {
        const u = normalizeHandle(String(r.username || ""));
        if (!u) continue;
        const isHok = Boolean(r.is_ambassador) || Number(r.referral_qualified_count || 0) >= 5 || u === "hokage22b";
        uniqueUsers.set(u, Boolean(uniqueUsers.get(u) || isHok));
      }
      const hokageCount = Array.from(uniqueUsers.values()).filter(Boolean).length;

      return await ok(
        req,
        "ECOSYSTEM_STATS",
        {
          passaportes_ativos: uniqueUsers.size,
          anuncios_vila_ativos: vilaActiveCount || 0,
          monte_hokage_membros: hokageCount,
          updated_at: new Date().toISOString(),
        },
        120,
      );
    }

    return await err(req, "ROUTE_NOT_FOUND", `Rota '${route}' não encontrada. Consulte GET /v1/health.`, 404);
  } catch (e) {
    console.error("public-api error:", e instanceof Error ? e.message : "unexpected_error");
    return await err(req, "INTERNAL_ERROR", "Erro ao processar consulta pública.", 500);
  }
});
