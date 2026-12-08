#!/usr/bin/env node
/**
 * Sincroniza ofertas reais e estatísticas da API pública do HOKAGE22B
 * diretamente no HTML estático de `site/index.html` durante o build/deploy.
 * Zero dependências externas (Node 20+).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT_DIR, 'site', 'index.html');

const API_BASE = 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api';
const TIMEOUT_MS = 8000;

const VILA_START = '<!-- HK_HOME_VILA_START -->';
const VILA_END = '<!-- HK_HOME_VILA_END -->';
const STATS_START = '<!-- HK_HOME_STATS_START -->';
const STATS_END = '<!-- HK_HOME_STATS_END -->';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatHomeCountry(code) {
  const c = String(code || '').trim().toUpperCase();
  if (!c || c === 'GLOBAL') return 'Online / Global';
  const names = {
    BR: 'Brasil',
    US: 'EUA',
    PT: 'Portugal',
    ES: 'Espanha',
    NG: 'Nigéria',
    PH: 'Filipinas',
    VN: 'Vietnã',
    IN: 'Índia',
    EU: 'Europa'
  };
  return names[c] || c;
}

function resolveSellerVerificationBadge(passport) {
  if (!passport || typeof passport !== 'object') return '';
  if (passport.is_pi_verified === false) {
    return '<span title="Conta criada com e-mail ou Google — ainda não é verificação Pi" style="font-size:0.66rem;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.36);color:#7dd3fc;padding:2px 7px;border-radius:999px;font-weight:700">🌐 Conta criada</span>';
  }
  const hasWallet = Boolean(passport.wallet_address && String(passport.wallet_address).indexOf('G') === 0);
  const tier = String(passport.journey_tier || '').toLowerCase();
  if (hasWallet || tier === 'hokage' || tier === 'construtor') {
    return '<span title="Pi conectado com critérios públicos ativos no Passaporte Hokage" style="font-size:0.66rem;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.38);color:#34d399;padding:2px 7px;border-radius:999px;font-weight:700">✓ Pi Verificado</span>';
  }
  return '<span title="Conta autenticada pelo Pi Browser" style="font-size:0.66rem;background:rgba(139,92,246,0.16);border:1px solid rgba(139,92,246,0.38);color:#c4b5fd;padding:2px 7px;border-radius:999px;font-weight:700">⚡ Pi conectado</span>';
}

function renderSkeletonHtml() {
  const skelCard =
    '<div class="hk-vila-skeleton" aria-hidden="true">' +
      '<div class="hk-skel-media"></div>' +
      '<div class="hk-skel-line" style="width:58%"></div>' +
      '<div class="hk-skel-line" style="width:86%;height:18px"></div>' +
      '<div class="hk-skel-line" style="width:94%"></div>' +
      '<div class="hk-skel-line" style="width:72%;margin-top:auto"></div>' +
    '</div>';
  return (
    '<div role="status" aria-label="Carregando ofertas recentes de A Vila" style="display:contents">' +
      skelCard + skelCard + skelCard +
    '</div>'
  );
}

function renderStatsHtml(statsData, vilaItems) {
  const parts = [];
  if (statsData && typeof statsData.passaportes_ativos === 'number') {
    const nPass = statsData.passaportes_ativos;
    parts.push('<span>🪪 <strong>' + nPass + '</strong> ' + (nPass === 1 ? 'Passaporte Hokage criado' : 'Passaportes Hokage criados') + '</span>');
  }
  if (statsData && typeof statsData.anuncios_vila_ativos === 'number') {
    const nAds = statsData.anuncios_vila_ativos;
    parts.push('<span>🏘️ <strong>' + nAds + '</strong> ' + (nAds === 1 ? 'oferta ativa em A Vila' : 'ofertas ativas em A Vila') + '</span>');
  }
  const uniqueCats = new Set();
  (vilaItems || []).forEach((ad) => {
    const cat = String((ad && ad.category) || '').trim().toLowerCase();
    if (cat) uniqueCats.add(cat);
  });
  if (uniqueCats.size > 0) {
    parts.push('<span>🏷️ <strong>' + uniqueCats.size + '</strong> ' + (uniqueCats.size === 1 ? 'categoria ativa' : 'categorias ativas') + '</span>');
  }

  if (!parts.length) {
    return '<div id="home-real-stats" class="hk-stats-strip" aria-live="polite"></div>';
  }
  return (
    '<div id="home-real-stats" class="hk-stats-strip" style="display:flex" aria-live="polite">' +
      parts.join('<span aria-hidden="true" style="opacity:0.4">·</span>') +
    '</div>'
  );
}

function renderVilaCardsHtml(vilaItems, passItems, maxItems = 3) {
  const sellerByHandle = Object.create(null);
  (passItems || []).forEach((prof) => {
    const h = String((prof && prof.username) || '').replace(/^@+/, '').toLowerCase();
    if (h) sellerByHandle[h] = prof;
  });

  const seenTitles = new Set();
  (vilaItems || []).forEach((ad) => {
    const rawAuthor = (ad.author && typeof ad.author === 'object')
      ? (ad.author.handle || ad.author.username || '')
      : (ad.author || ad.author_username || '');
    const s = String(rawAuthor).replace(/^@+/, '').toLowerCase();
    const t = String(ad.title || '').trim().toLowerCase();
    if (s && t) seenTitles.add(s + '::' + t);
  });

  const vitrineItems = [];
  (passItems || []).forEach((prof) => {
    const handle = String((prof && prof.username) || '').replace(/^@+/, '').toLowerCase();
    if (!handle || !Array.isArray(prof.products)) return;
    let countForSeller = 0;
    prof.products.forEach((prod) => {
      if (countForSeller >= 3) return;
      const title = String((prod && prod.title) || '').trim();
      if (!title || seenTitles.has(handle + '::' + title.toLowerCase())) return;
      const price = String((prod && prod.price) || '').trim();
      const priceFiat = String((prod && prod.price_fiat) || '').trim();
      const hasPi = /π|\bpi\b/i.test(price);
      const hasFiat = Boolean(priceFiat) || /^(R\$|\$|€|USD|EUR|BRL)/i.test(price);
      const payMode = (hasPi && hasFiat) ? 'pi_fiat' : (hasFiat ? 'fiat' : 'pi');
      const combinedPrice = (price && priceFiat) ? (price + ' + ' + priceFiat) : (price || priceFiat || '');
      vitrineItems.push({
        id: 'vitrine_' + handle + '_' + countForSeller,
        is_vitrine_product: true,
        plan_tier: 'vitrine',
        author: handle,
        title,
        description: (prod && prod.description) || ('Disponível no catálogo do Passaporte Hokage @' + handle),
        payment_modes: payMode,
        item_price: combinedPrice,
        country_code: 'GLOBAL',
        image_url: (prod && prod.image_url) || ''
      });
      countForSeller++;
    });
  });

  const items = (vilaItems || []).concat(vitrineItems);
  if (!items.length) {
    return (
      '<div style="grid-column:1/-1;text-align:center;padding:34px 20px;border-radius:16px;background:rgba(255,255,255,0.03);border:1px solid rgba(245,158,11,0.28)">' +
        '<div style="font-size:2rem;margin-bottom:8px">🏘️</div>' +
        '<h3 style="color:#fff;margin:0 0 6px;font-size:1.1rem">Ainda não há ofertas ativas publicadas</h3>' +
        '<p style="color:var(--text-secondary);font-size:0.88rem;max-width:480px;margin:0 auto 14px">Seja um dos primeiros vendedores a cadastrar um produto ou serviço em A Vila.</p>' +
        '<a href="mural?publish=1" data-track="view_offers_click" class="portal-btn portal-btn--amber portal-btn--sm">📢 Publicar primeira oferta</a>' +
      '</div>'
    );
  }

  return items.slice(0, maxItems).map((ad) => {
    const isVitrine = Boolean(ad.is_vitrine_product);
    const rawTier = String(ad.plan_tier || ad.tier || ad.plan || 'bronze').toLowerCase();
    const tier = isVitrine ? 'vitrine' : (['ouro', 'prata', 'bronze', 'gratis'].includes(rawTier) ? rawTier : 'bronze');
    const rawAuthorObj = (ad.author && typeof ad.author === 'object')
      ? (ad.author.handle || ad.author.username || '@pioneiro')
      : (ad.author || ad.author_username || '@pioneiro');
    const authorRaw = String(rawAuthorObj).replace(/^@+/, '') || 'pioneiro';
    const sellerProfile = sellerByHandle[authorRaw.toLowerCase()] || null;
    const verifBadgeHtml = resolveSellerVerificationBadge(sellerProfile);

    const rawPay = String(ad.payment_modes || 'pi').toLowerCase();
    const payBadgeHtml = (rawPay === 'pi_fiat' || rawPay === 'pi_reais')
      ? '<span style="font-size:0.68rem;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.32);color:#fcd34d;padding:2px 7px;border-radius:999px;font-weight:700">⚡💵 Pi + Moeda</span>'
      : ((rawPay === 'fiat' || rawPay === 'reais')
        ? '<span style="font-size:0.68rem;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.32);color:#6ee7b7;padding:2px 7px;border-radius:999px;font-weight:700">💵 Só Moeda</span>'
        : '<span style="font-size:0.68rem;background:rgba(139,92,246,0.14);border:1px solid rgba(139,92,246,0.32);color:#ddd6fe;padding:2px 7px;border-radius:999px;font-weight:700">⚡ Somente Pi</span>');

    const placeLabel = (ad.location && String(ad.location).trim())
      ? String(ad.location).trim()
      : (ad.country_code ? formatHomeCountry(ad.country_code) : '');
    const placeHtml = placeLabel
      ? '<span style="font-size:0.72rem;color:#a1a1aa">📍 ' + esc(placeLabel) + '</span>'
      : '';

    const rawPriceStr = ad.item_price != null ? String(ad.item_price).trim() : '';
    let itemPriceText = 'A combinar';
    if (rawPriceStr) {
      if (rawPriceStr.indexOf('π') !== -1 || rawPriceStr.indexOf('+') !== -1 || /^(R\$|\$|€|USD|EUR|BRL)/i.test(rawPriceStr)) {
        itemPriceText = esc(rawPriceStr);
      } else {
        const n = parseFloat(rawPriceStr.replace(',', '.'));
        const curr = String(ad.item_currency || 'PI').toUpperCase();
        if (Number.isFinite(n) && n > 0) {
          itemPriceText = curr === 'PI'
            ? esc(Number(n.toFixed(4)).toString() + ' π')
            : (curr === 'BRL'
              ? esc('R$ ' + n.toFixed(2).replace('.', ','))
              : esc((curr === 'USD' ? 'US$ ' : (curr === 'EUR' ? '€ ' : curr + ' ')) + n.toFixed(2)));
        }
      }
    }

    const targetHref = isVitrine
      ? ('mural?seller=' + encodeURIComponent(authorRaw))
      : ('mural?ad=' + encodeURIComponent(ad.id || ''));
    const safeImg = (ad.image_url && /^https:\/\//i.test(ad.image_url)) ? esc(ad.image_url) : '';
    const bannerHtml = safeImg
      ? '<div class="pioneer-card__banner"><img src="' + safeImg + '" alt="' + esc(ad.title || 'Foto da oferta') + '" loading="lazy" /></div>'
      : '';

    return (
      '<article class="pioneer-card pioneer-card--' + tier + '">' +
        bannerHtml +
        '<div class="pioneer-card__top">' +
          '<a href="pioneiro?u=' + encodeURIComponent(authorRaw) + '" class="pioneer-card__author">@' + esc(authorRaw) + '</a>' +
          verifBadgeHtml +
        '</div>' +
        '<h3 class="pioneer-card__title">' + esc(ad.title || '') + '</h3>' +
        '<p class="pioneer-card__desc">' + esc(String(ad.description || '').slice(0, 140)) + '</p>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
          payBadgeHtml +
          placeHtml +
        '</div>' +
        '<div class="pioneer-card__footer" style="flex-wrap:wrap;gap:8px">' +
          '<a href="' + targetHref + '" data-track="offer_contact_click" data-track-detail="' + esc(String(ad.title || 'Oferta').slice(0, 40)) + '" class="pioneer-card__link">Contatar / Ver oferta →</a>' +
          '<span class="pioneer-card__price-tag" style="white-space:nowrap">' + itemPriceText + '</span>' +
        '</div>' +
      '</article>'
    );
  }).join('\n          ');
}

function replaceSection(html, startMarker, endMarker, replacementInner) {
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('Marcadores não encontrados em site/index.html: ' + startMarker + ' .. ' + endMarker);
  }
  const before = html.slice(0, startIdx + startMarker.length);
  const after = html.slice(endIdx);
  return before + '\n          ' + replacementInner + '\n          ' + after;
}

async function fetchJson(endpoint, signal) {
  const res = await fetch(API_BASE + endpoint, {
    headers: { Accept: 'application/json' },
    signal
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' em ' + endpoint);
  return res.json();
}

async function main() {
  const html = await fs.readFile(INDEX_PATH, 'utf8');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const [vilaJson, passJson, statsJson] = await Promise.all([
      fetchJson('/v1/vila?limit=10', controller.signal),
      fetchJson('/v1/passaportes?limit=25&include_avatar=false', controller.signal).catch(() => ({})),
      fetchJson('/v1/stats', controller.signal).catch(() => ({}))
    ]);
    clearTimeout(timer);

    if (!vilaJson || vilaJson.ok === false) {
      throw new Error('Resposta inválida da API /v1/vila');
    }

    const vilaItems = (vilaJson.data && Array.isArray(vilaJson.data.items))
      ? vilaJson.data.items
      : (Array.isArray(vilaJson.items) ? vilaJson.items : []);
    const passItems = (passJson && passJson.data && Array.isArray(passJson.data.items))
      ? passJson.data.items
      : (Array.isArray(passJson && passJson.items) ? passJson.items : []);
    const statsData = (statsJson && statsJson.ok !== false && statsJson.data) ? statsJson.data : null;

    const cardsHtml = renderVilaCardsHtml(vilaItems, passItems, 3);
    const statsHtml = renderStatsHtml(statsData, vilaItems);

    let updated = replaceSection(html, STATS_START, STATS_END, statsHtml);
    updated = replaceSection(updated, VILA_START, VILA_END, cardsHtml);

    await fs.writeFile(INDEX_PATH, updated, 'utf8');
    console.log(
      '[sync-home-offers] Sincronizado:',
      vilaItems.length, 'anúncio(s) na Vila,',
      passItems.length, 'passaporte(s), stats=',
      statsData ? `${statsData.passaportes_ativos ?? '-'}/${statsData.anuncios_vila_ativos ?? '-'}` : 'off'
    );
  } catch (err) {
    clearTimeout(timer);
    const startIdx = html.indexOf(VILA_START);
    const endIdx = html.indexOf(VILA_END);
    const currentVilaSlice = (startIdx !== -1 && endIdx !== -1) ? html.slice(startIdx, endIdx) : '';
    const hasPrerenderedCards = currentVilaSlice.indexOf('class="pioneer-card') !== -1;

    if (hasPrerenderedCards) {
      console.warn('[sync-home-offers] Falha ao consultar API (' + err.message + '). Mantendo cards já pré-renderizados.');
      return;
    }

    const updated = replaceSection(html, VILA_START, VILA_END, renderSkeletonHtml());
    await fs.writeFile(INDEX_PATH, updated, 'utf8');
    console.warn('[sync-home-offers] Falha ao consultar API (' + err.message + '). Aplicado skeleton acessível.');
  }
}

main();
