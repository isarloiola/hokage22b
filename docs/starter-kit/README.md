# Pi dApp Starter Kit (GitHub Pages + Supabase Free)

Modelo mínimo e funcional extraído da arquitetura do **HOKAGE22B** para quem quer colocar um dApp na **Pi Network** no ar em poucos minutos, sem servidor pago e seguindo as regras de segurança do ecossistema (Zero Passphrase + validação no servidor).

## O que vem neste kit

1. `index.html` — Página mínima com **Pi SDK v2.0** (login + botão de pagamento teste em Sandbox/Produção).
2. `pi-payment-minimal.ts` — Edge Function Supabase (Deno) que valida o token em `api.minepi.com/v2/me`, aprova (`approve`) e completa (`complete`) o pagamento na API oficial da Pi.
3. `schema.sql` — Tabela mínima `transacoes_pi` com RLS ativado (leitura segura / escrita apenas via `service_role`).

## Integrando Passaportes, Carteiras e Cotação Pi via SDK v2 / TypeScript

Além dos pagamentos Pi, você pode consumir dados públicos do portal **HOKAGE22B** no seu front-end ou back-end Next.js/React com zero configuração de chaves:

- **Widget em 2 linhas (`full`, `card` ou `compact`):**
  ```html
  <div data-hokage-passport="hokage22b" data-layout="full" data-theme="auto"></div>
  <script src="https://hokage22b.com/assets/js/hokage-embed.js" async></script>
  ```
- **SDK ES Module + TypeScript (`.mjs` + `.d.ts`):**
  Copie [`site/assets/js/hokage-sdk.mjs`](../../site/assets/js/hokage-sdk.mjs) e [`site/assets/js/hokage-sdk.d.ts`](../../site/assets/js/hokage-sdk.d.ts) para o seu projeto:
  ```ts
  import { HokageSDK } from './hokage-sdk.mjs';

  const passport = await HokageSDK.getPassport('hokage22b', {
    includeAvatar: false,
    excludeSocials: ['whatsapp'],
    excludeCommunityLinks: true,
  });

  // Validação segura via POST (evita expor chaves S... em URLs/logs)
  const check = await HokageSDK.validateWallet(address);

  // Conversor Pi ↔ BRL / USD / EUR
  const brl = await HokageSDK.convertPrice({ amount: 7.5, from: 'PI', to: 'BRL' });
  ```
- **Especificação OpenAPI 3.1.0:** `GET https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/openapi.json`
- **Domínio personalizado gratuito (`api.hokage22b.com`):** consulte [`docs/API_CUSTOM_DOMAIN.md`](../API_CUSTOM_DOMAIN.md).

## Passo a passo rápido (10 minutos)

1. Crie um projeto gratuito no **Supabase** e execute o `schema.sql` no SQL Editor.
2. Copie `pi-payment-minimal.ts` para `supabase/functions/pi-payment/index.ts` e faça deploy:
   ```bash
   npx supabase secrets set PI_SERVER_API_KEY=sua_chave_do_pi_developer_portal
   npx supabase functions deploy pi-payment --no-verify-jwt
   ```
3. No `index.html`, substitua `SUPABASE_FUNCTION_URL` pela URL da sua Edge Function.
4. Publique o `index.html` no **GitHub Pages** e cadastre o domínio no **Pi Developer Portal** (`develop.pi`).
5. Teste no **Pi Browser** (ou no Sandbox em `sandbox.minepi.com`).
