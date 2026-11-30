import { assertEquals, assertMatch, assertStringIncludes } from "https://deno.land/std@0.168.0/testing/asserts.ts";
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
} from "./core.ts";

function buildValidTestAddress(fillByte = 0x42): string {
  const bytes = new Uint8Array(35);
  bytes[0] = 6 << 3; // Ed25519 public key version byte ('G')
  for (let i = 1; i < 33; i++) bytes[i] = (fillByte + i) & 0xff;
  let crc = 0x0000;
  for (let i = 0; i < 33; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  bytes[33] = crc & 0xff;
  bytes[34] = (crc >>> 8) & 0xff;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let val = 0;
  let out = "";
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

Deno.test("normalizePublicUrl resolves site paths and enforces https", () => {
  assertEquals(
    normalizePublicUrl("assets/img/ebook-ia-na-pratica.png"),
    "https://hokage22b.com/assets/img/ebook-ia-na-pratica.png",
  );
  assertEquals(normalizePublicUrl("http://hokage22b.com/pioneiro?u=test"), "https://hokage22b.com/pioneiro?u=test");
  assertEquals(normalizePublicUrl("javascript:alert(1)"), null);
  assertEquals(normalizePublicUrl("data:text/html,<script>"), null);
  assertEquals(normalizePublicUrl("http://insecure.example.com/a.png"), null);
});

Deno.test("projectPassport keeps v1 compat, optimizes avatar, normalizes URLs and applies filters", () => {
  const sampleRow = {
    uid: "secret-uid-should-never-leak",
    email: "private@example.com",
    username: "hokage22b",
    bio: "Fundador",
    avatar_url: "data:image/png;base64,iVBORw0KGgo=",
    wallet_address: buildValidTestAddress(),
    whatsapp_url: "https://chat.whatsapp.com/ABC123",
    youtube_url: "https://youtube.com/@hokage22b",
    products: [
      {
        title: "E-book IA na Prática",
        price_pi: 7.5,
        price_fiat: "R$ 29,90",
        link: "https://hokage22b.com/ebook",
        image_url: "assets/img/ebook-ia-na-pratica.png",
      },
      {
        title: "Grupo VIP",
        price_pi: 0,
        link: "https://chat.whatsapp.com/XYZ999",
        image_url: "javascript:alert(1)",
      },
    ],
  };

  const full = projectPassport(sampleRow);
  assertEquals(full.avatar_url, "data:image/png;base64,iVBORw0KGgo=");
  assertStringIncludes(String(full.avatar_image_url), "/v1/passaportes/avatar?u=hokage22b");
  assertEquals(full.products[0].image_url, "https://hokage22b.com/assets/img/ebook-ia-na-pratica.png");
  assertEquals(full.products[1].image_url, null);
  assertEquals("uid" in full, false);
  assertEquals("email" in full, false);

  const leanFiltered = projectPassport(sampleRow, {
    includeAvatar: false,
    excludeSocials: new Set(["whatsapp"]),
    excludeCommunityLinks: true,
  });
  assertEquals(leanFiltered.avatar_url, null);
  assertStringIncludes(String(leanFiltered.avatar_image_url), "/v1/passaportes/avatar?u=hokage22b");
  assertEquals(leanFiltered.socials.whatsapp_url, null);
  assertEquals(leanFiltered.socials.youtube_url, "https://youtube.com/@hokage22b");
  assertEquals(leanFiltered.products.length, 1);

  const deduped = dedupePassports([leanFiltered]);
  assertEquals(deduped.length, 1);
});

Deno.test("projectVilaAd normalizes relative image_url to https://hokage22b.com", () => {
  const ad = projectVilaAd({
    id: "1",
    title: "Consultoria Pi",
    image_url: "assets/img/capa.png",
    link_url: "https://hokage22b.com/pioneiro?u=hokage22b",
    pioneer_username: "hokage22b",
  });
  assertEquals(ad.image_url, "https://hokage22b.com/assets/img/capa.png");
});

Deno.test("decodeBase64DataImage decodes PNG base64 URI", () => {
  const decoded = decodeBase64DataImage("data:image/png;base64,AQID");
  assertEquals(decoded?.contentType, "image/png");
  assertEquals(Array.from(decoded?.bytes || []), [1, 2, 3]);
});

Deno.test("validatePiPublicAddress classifies valid, typo, length, prefix and secret S... keys", () => {
  const validAddr = buildValidTestAddress();
  const okRes = validatePiPublicAddress(validAddr);
  assertEquals(okRes.valid, true);
  assertEquals(okRes.is_secret_key, false);
  assertEquals(okRes.error_code, "OK");

  const mutated = validAddr.slice(0, -1) + (validAddr.endsWith("A") ? "B" : "A");
  const badCrc = validatePiPublicAddress(mutated);
  assertEquals(badCrc.valid, false);
  assertEquals(badCrc.error_code, "INVALID_CHECKSUM");

  const secRes = validatePiPublicAddress("S" + validAddr.slice(1));
  assertEquals(secRes.valid, false);
  assertEquals(secRes.is_secret_key, true);
  assertEquals(secRes.error_code, "SECRET_KEY_DETECTED");
  assertEquals(secRes.address, "");

  assertEquals(validatePiPublicAddress("X" + validAddr.slice(1)).error_code, "INVALID_PREFIX");
  assertEquals(validatePiPublicAddress("GABC").error_code, "INVALID_LENGTH");
});

Deno.test("convertPiAmount converts PI <-> BRL accurately", () => {
  const piToBrl = convertPiAmount(7.5, "PI", "BRL", { price: 2.5, price_usd: 0.5, source: "coingecko" });
  assertEquals(piToBrl.ok, true);
  if (piToBrl.ok) {
    assertEquals(piToBrl.converted_amount, 18.75);
  }

  const brlToPi = convertPiAmount(10, "BRL", "PI", { price: 2.5, price_usd: 0.5, source: "coingecko" });
  assertEquals(brlToPi.ok, true);
  if (brlToPi.ok) {
    assertEquals(brlToPi.converted_amount, 4);
  }
});

Deno.test("buildBadgeSvg escapes XSS payloads cleanly", () => {
  const svg = buildBadgeSvg({
    handle: 'evil"><script>alert(1)</script>',
    tier: "hokage",
    isFounder: true,
    theme: "dark",
  });
  assertMatch(svg, /^<svg /);
  assertEquals(svg.includes("<script>"), false);
  assertStringIncludes(svg, "Fundador Oficial");
});

Deno.test("OpenAPI spec and ETag helpers work as expected", async () => {
  const spec = buildOpenApiSpec("https://api.hokage22b.com");
  assertEquals(spec.openapi, "3.1.0");
  const etag = await computeEtag('{"ok":true}');
  assertEquals(matchesIfNoneMatch(etag, etag), true);
  assertEquals(matchesIfNoneMatch('"other"', etag), false);
});

Deno.test("resolveApiBaseUrl forces https and /functions/v1 behind Supabase gateway and api.hokage22b.com", () => {
  assertEquals(
    resolveApiBaseUrl(new URL("http://yhzoehwkuxteihsnagcj.supabase.co/public-api/v1/passaportes")),
    "https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api",
  );
  assertEquals(
    resolveApiBaseUrl(new URL("http://yhzoehwkuxteihsnagcj.supabase.co/public-api/v1/passaportes"), "api.hokage22b.com"),
    "https://api.hokage22b.com",
  );
});
