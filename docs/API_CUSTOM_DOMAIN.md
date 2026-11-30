# Roteiro Opcional de Domínio Limpo (`api.hokage22b.com`) — Custo Zero

Hoje a API pública roda diretamente na Edge Function gratuita do Supabase:

```
https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/*
```

Quando quiser oferecer URLs curtas e elegantes (`https://api.hokage22b.com/v1/*`) mantendo **100% custo zero** e **retrocompatibilidade total com a URL do Supabase**, use o plano gratuito do **Cloudflare Workers** (100.000 requisições/dia grátis).

## Passo a passo (5 minutos)

### 1. Criar um Cloudflare Worker gratuito
No painel da Cloudflare → **Workers & Pages** → **Create Worker** (`hokage-api-proxy`) e cole:

```javascript
const UPSTREAM = "https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api";

export default {
  async fetch(request) {
    const incomingUrl = new URL(request.url);
    const targetUrl = new URL(UPSTREAM + incomingUrl.pathname + incomingUrl.search);

    const headers = new Headers(request.headers);
    headers.set("X-Forwarded-Host", incomingUrl.host);

    const reqInit = {
      method: request.method,
      headers,
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      reqInit.body = request.body;
    }

    const resp = await fetch(targetUrl.toString(), reqInit);
    const outHeaders = new Headers(resp.headers);
    outHeaders.set("Access-Control-Allow-Origin", "*");

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders,
    });
  },
};
```

### 2. Mapear o subdomínio `api.hokage22b.com`
1. No Worker → **Settings → Domains & Routes → Add → Custom Domain**.
2. Informe `api.hokage22b.com` (se o DNS da `hokage22b.com` já estiver na Cloudflare, o registro CNAME e o SSL são criados automaticamente).
3. Caso o DNS fique em outro provedor, crie um registro `CNAME api -> <seu-worker>.workers.dev` ou ative apenas a zona DNS gratuita na Cloudflare.

### 3. Como a API se comporta no domínio limpo
- `resolveApiBaseUrl` já detecta automaticamente `api.hokage22b.com` para gerar `avatar_image_url` e `openapi.json` apontando para o host limpo.
- O Widget v2 e o SDK v2 aceitam `data-api-base="https://api.hokage22b.com/v1"` ou `HokageSDK.setBaseUrl("https://api.hokage22b.com")`.
- Todas as integrações existentes com a URL do Supabase continuam funcionando sem quebra.
