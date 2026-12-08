import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {
  buildBadgeSvg,
  buildOpenApiSpec,
  computeEtag,
  convertPiAmount,
  decodeBase64DataImage,
  dedupePassports,
  matchesIfNoneMatch,
  normalizePublicUrl,
  projectPassport,
  projectVilaAd,
  resolveApiBaseUrl,
  validatePiPublicAddress,
} from './core.ts';
import { createHokageClient } from '../../../site/assets/js/hokage-sdk.mjs';

const require = createRequire(import.meta.url);
const UmdSDK = require('../../../site/assets/js/hokage-sdk.js');

function buildValidTestAddress(fillByte = 0x42) {
  const bytes = new Uint8Array(35);
  bytes[0] = 6 << 3;
  for (let i = 1; i < 33; i++) bytes[i] = (fillByte + i) & 0xff;
  let crc = 0x0000;
  for (let i = 0; i < 33; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  bytes[33] = crc & 0xff;
  bytes[34] = (crc >>> 8) & 0xff;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let val = 0;
  let out = '';
  for (const byte of bytes) {
    val = (val << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}

test('normalizePublicUrl converts relative site paths and enforces https-only', () => {
  assert.equal(
    normalizePublicUrl('assets/img/ebook-ia-na-pratica.png'),
    'https://hokage22b.com/assets/img/ebook-ia-na-pratica.png'
  );
  assert.equal(
    normalizePublicUrl('./assets/img/capa.jpg'),
    'https://hokage22b.com/assets/img/capa.jpg'
  );
  assert.equal(
    normalizePublicUrl('http://hokage22b.com/pioneiro?u=hokage22b'),
    'https://hokage22b.com/pioneiro?u=hokage22b'
  );
  assert.equal(normalizePublicUrl('javascript:alert(1)'), null);
  assert.equal(normalizePublicUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(normalizePublicUrl('http://evil.example/phish'), null);
});

test('projectPassport preserves v1 fields, omits base64 when include_avatar=false and filters whatsapp/community links', () => {
  const row = {
    uid: 'private-uuid',
    email: 'secret@example.com',
    username: 'hokage22b',
    bio: 'Fundador da plataforma',
    avatar_url: 'data:image/png;base64,iVBORw0KGgo=',
    wallet_address: buildValidTestAddress(),
    whatsapp_url: 'https://chat.whatsapp.com/ABC123',
    youtube_url: 'https://youtube.com/@hokage22b',
    products: [
      {
        title: 'E-book IA na Prática',
        price_pi: 7.5,
        price_fiat: 'R$ 29,90',
        link: 'https://hokage22b.com/ebook',
        image_url: 'assets/img/ebook-ia-na-pratica.png',
      },
      {
        title: 'Grupo VIP WhatsApp',
        price_pi: 0,
        link: 'https://chat.whatsapp.com/INVITE999',
        image_url: 'javascript:alert(1)',
      },
    ],
  };

  const defaultPassport = projectPassport(row);
  assert.equal(defaultPassport.avatar_url, 'data:image/png;base64,iVBORw0KGgo=');
  assert.match(String(defaultPassport.avatar_image_url), /\/v1\/passaportes\/avatar\?u=hokage22b$/);
  assert.equal(defaultPassport.products[0].image_url, 'https://hokage22b.com/assets/img/ebook-ia-na-pratica.png');
  assert.equal(defaultPassport.products[1].image_url, null);
  assert.equal('uid' in defaultPassport, false);
  assert.equal('email' in defaultPassport, false);

  const lean = projectPassport(row, {
    includeAvatar: false,
    excludeSocials: new Set(['whatsapp']),
    excludeCommunityLinks: true,
  });
  assert.equal(lean.avatar_url, null);
  assert.match(String(lean.avatar_image_url), /\/v1\/passaportes\/avatar\?u=hokage22b$/);
  assert.equal(lean.socials.whatsapp_url, null);
  assert.equal(lean.socials.youtube_url, 'https://youtube.com/@hokage22b');
  assert.equal(lean.products.length, 1);
  assert.equal(dedupePassports([lean]).length, 1);
});

test('projectVilaAd ensures image_url and link_url are safe absolute HTTPS URLs', () => {
  const ad = projectVilaAd({
    id: '42',
    title: 'Mentoria Pi',
    location: 'São Paulo, BR',
    image_url: 'assets/img/mentoria.png',
    link_url: 'javascript:void(0)',
    pioneer_username: '@Hokage22b',
  });
  assert.equal(ad.location, 'São Paulo, BR');
  assert.equal(ad.image_url, 'https://hokage22b.com/assets/img/mentoria.png');
  assert.equal(ad.link_url, null);
  assert.equal(ad.author.handle, '@hokage22b');
});

test('decodeBase64DataImage decodes PNG/JPEG data URIs safely', () => {
  const png = decodeBase64DataImage('data:image/png;base64,AQIDBA==');
  assert.ok(png);
  assert.equal(png.contentType, 'image/png');
  assert.deepEqual(Array.from(png.bytes), [1, 2, 3, 4]);
  assert.equal(decodeBase64DataImage('data:image/svg+xml;base64,PHN2Zz4='), null);
});

test('validatePiPublicAddress handles valid keys, checksum errors, length, prefix and secret S... keys', () => {
  const validAddr = buildValidTestAddress(0x11);
  const okRes = validatePiPublicAddress(validAddr);
  assert.equal(okRes.valid, true);
  assert.equal(okRes.is_secret_key, false);
  assert.equal(okRes.error_code, 'OK');
  assert.equal(okRes.address, validAddr);

  const badCheck = validatePiPublicAddress(validAddr.slice(0, -1) + (validAddr.endsWith('A') ? 'B' : 'A'));
  assert.equal(badCheck.valid, false);
  assert.equal(badCheck.error_code, 'INVALID_CHECKSUM');

  const secret = validatePiPublicAddress('S' + validAddr.slice(1));
  assert.equal(secret.valid, false);
  assert.equal(secret.is_secret_key, true);
  assert.equal(secret.error_code, 'SECRET_KEY_DETECTED');
  assert.equal(secret.address, '');

  assert.equal(validatePiPublicAddress('M' + validAddr.slice(1)).error_code, 'INVALID_PREFIX');
  assert.equal(validatePiPublicAddress('G12345').error_code, 'INVALID_LENGTH');
});

test('convertPiAmount supports PI <-> BRL|USD|EUR conversion', () => {
  const res1 = convertPiAmount(7.5, 'PI', 'BRL', { price: 2.5, price_usd: 0.5, source: 'coingecko', cached: true });
  assert.equal(res1.ok, true);
  if (res1.ok) {
    assert.equal(res1.converted_amount, 18.75);
    assert.equal(res1.rate, 2.5);
  }

  const res2 = convertPiAmount(50, 'BRL', 'PI', { price: 2.5, price_usd: 0.5, source: 'coingecko' });
  assert.equal(res2.ok, true);
  if (res2.ok) {
    assert.equal(res2.converted_amount, 20);
  }

  const badPair = convertPiAmount(10, 'BRL', 'USD', { price: 2.5 });
  assert.equal(badPair.ok, false);
});

test('buildBadgeSvg renders valid SVG and prevents XSS injection', () => {
  const svg = buildBadgeSvg({
    handle: '"><script>alert(1)</script>',
    tier: 'hokage',
    isFounder: true,
    theme: 'dark',
  });
  assert.match(svg, /^<svg /);
  assert.equal(svg.includes('<script>'), false);
  assert.ok(svg.includes('Fundador Oficial'));
});

test('OpenAPI 3.1 spec and ETag matching work cleanly', async () => {
  const spec = buildOpenApiSpec('https://api.hokage22b.com');
  assert.equal(spec.openapi, '3.1.0');
  assert.ok(spec.paths['/v1/tools/convert']);
  assert.ok(spec.paths['/v1/tools/validate-wallet'].post);
  assert.ok(spec.paths['/v1/passaportes/avatar']);
  assert.ok(spec.paths['/v1/badge']);

  const etag = await computeEtag('{"hello":"world"}');
  assert.equal(matchesIfNoneMatch(etag, etag), true);
  assert.equal(matchesIfNoneMatch('*', etag), true);
  assert.equal(matchesIfNoneMatch('W/"deadbeef"', etag), false);
});

test('SDK v2 ESM & UMD send POST on validateWallet and construct v2 URLs', async () => {
  const calls = [];
  const mockFetch = async (url, init = {}) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          ok: true,
          api_version: 'v1',
          code: 'OK',
          data: {
            valid: false,
            is_secret_key: true,
            error_code: 'SECRET_KEY_DETECTED',
            passport: { username: 'hokage22b' },
            converted_amount: 18.75,
          },
        };
      },
    };
  };

  const client = createHokageClient({ baseUrl: 'https://api.hokage22b.com', fetch: mockFetch });
  await client.validateWallet('SSECRETKEYDONOTLOG');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].url, 'https://api.hokage22b.com/v1/tools/validate-wallet');
  assert.equal(calls[0].init.body, JSON.stringify({ address: 'SSECRETKEYDONOTLOG' }));

  await client.getPassport('hokage22b', {
    includeAvatar: false,
    excludeSocials: ['whatsapp'],
    excludeCommunityLinks: true,
  });
  assert.match(calls[1].url, /include_avatar=false/);
  assert.match(calls[1].url, /exclude_socials=whatsapp/);
  assert.match(calls[1].url, /exclude_community_links=true/);

  assert.equal(client.getAvatarUrl('@Hokage22B'), 'https://api.hokage22b.com/v1/passaportes/avatar?u=hokage22b');
  assert.equal(
    client.getBadgeUrl('@Hokage22B', { theme: 'light' }),
    'https://api.hokage22b.com/v1/badge?u=hokage22b&theme=light'
  );
  assert.equal(typeof UmdSDK.convertPrice, 'function');
  assert.equal(typeof UmdSDK.getOpenApiSpec, 'function');
});

test('resolveApiBaseUrl forces https and /functions/v1 behind Supabase gateway and api.hokage22b.com', () => {
  assert.equal(
    resolveApiBaseUrl(new URL('http://yhzoehwkuxteihsnagcj.supabase.co/public-api/v1/passaportes')),
    'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api'
  );
  assert.equal(
    resolveApiBaseUrl(new URL('http://yhzoehwkuxteihsnagcj.supabase.co/public-api/v1/passaportes'), 'api.hokage22b.com'),
    'https://api.hokage22b.com'
  );
});
