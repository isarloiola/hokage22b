/**
 * ============================================================
 * HOKAGE22B.COM — Configuração Centralizada do Portal (v2.0)
 * ============================================================
 * Administra todos os dados comerciais, links sociais, produtos,
 * metadados e parâmetros da plataforma de forma unificada.
 */

(function () {
  'use strict';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isValidPiPublicKey(address) {
    if (!address || typeof address !== 'string') return false;
    var clean = address.trim();
    if (!/^G[A-Z2-7]{55}$/.test(clean)) return false;
    try {
      var RFC4648 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      var bits = 0;
      var value = 0;
      var bytes = [];
      for (var i = 0; i < clean.length; i++) {
        var idx = RFC4648.indexOf(clean[i]);
        if (idx === -1) return false;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
          bytes.push((value >>> (bits - 8)) & 255);
          bits -= 8;
        }
      }
      if (bytes.length !== 35 || bytes[0] !== 48) return false;
      var crc = 0x0000;
      for (var j = 0; j < 33; j++) {
        var code = (crc >>> 8) & 0xff;
        code ^= bytes[j] & 0xff;
        code ^= code >>> 4;
        crc = (crc << 8) & 0xffff;
        crc ^= code;
        code = (code << 5) & 0xffff;
        crc ^= code;
        code = (code << 7) & 0xffff;
        crc ^= code;
      }
      var expectedCrc = bytes[33] | (bytes[34] << 8);
      return crc === expectedCrc;
    } catch (_) {
      return false;
    }
  }

  window.HokageUtils = {
    escapeHtml: escapeHtml,
    isValidPiPublicKey: isValidPiPublicKey
  };

  window.HOKAGE_CONFIG = {
    piNetwork: {
      // false = Pi Browser direto em produção (hokage22b.com)
      // true  = Ativado automaticamente no Sandbox (sandbox.minepi.com / ?sandbox=true)
      sandbox: (function () {
        try {
          var host = (window.location.hostname || '').toLowerCase();
          var isProdDomain = host === 'hokage22b.com' || host === 'www.hokage22b.com';
          var ref = (document.referrer || '').toLowerCase();
          if (ref.indexOf('sandbox.minepi.com') !== -1 || host === 'localhost' || host === '127.0.0.1') {
            return true;
          }
          if (isProdDomain) return false;
          var q = new URLSearchParams(window.location.search);
          if (q.get('sandbox') === 'true' || q.get('sandbox') === '1') return true;
          if (q.get('sandbox') === 'false' || q.get('sandbox') === '0') return false;
          return false;
        } catch (_) {
          return false;
        }
      })(),
      version: '2.0'
    },

    brand: {
      name: 'HOKAGE22B',
      founder: 'Isar Loiola',
      domain: 'https://hokage22b.com',
      canonicalUrl: 'https://hokage22b.com/',
      slogan: 'O futuro não se espera. Constrói-se.',
      complementaryMessage: 'Um espaço independente para explorar tecnologia, compartilhar conhecimento e descobrir novas possibilidades na economia digital.',
      contactEmail: 'contato@hokage22b.com',
      commercialEmail: 'contato@hokage22b.com',
      piReferralCode: 'hokage22b',
      piWalletAddress: 'GA5FXF675WIQ47TQJP7X7ZK44ADLTKTKVYECRCVST6V3H5Z2MLB5XPUR'
    },

    businessApiUrl: 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/business-api',
    piHorizon: {
      testnet: 'https://api.testnet.minepi.com',
      mainnet: 'https://api.mainnet.minepi.com'
    },

    social: {
      youtube: 'https://www.youtube.com/@justhokage22b',
      instagram: 'https://instagram.com/hokage22b',
      twitter: 'https://twitter.com/hokage22b',
      github: 'https://github.com/isarloiola/hokage22b',
      linkedin: 'https://www.linkedin.com/in/isarloiola/',
      telegram: 'https://t.me/hokage22b_oficial_bot',
      communityWhatsapp: 'https://chat.whatsapp.com/JR6vrB10rCfGYCg3E3BRrE?s=cl&p=a&iam=2'
    },

    manual: {
      title: 'Manual Pi Network',
      subtitle: 'Do primeiro clique ao uso consciente: Pi, dinheiro, tecnologia e Brasil',
      edition: 'Edição 1.0 (Revisão Trimestral)',
      lastUpdated: 'Outubro de 2026',
      pdfPath: 'downloads/Manual-Pi-Network.pdf',
      epubPath: 'downloads/Manual-Pi-Network.epub',
      isFree: true,
      pages: '23 Capítulos'
    },

    products: {
      'pi-para-seu-negocio': {
        id: 'pi-para-seu-negocio',
        title: 'Pi para seu negócio',
        subtitle: 'O Guia Prático para Empreendedores e Comerciantes',
        pricePi: '3.14 π',
        pricePiValue: 3.14,
        priceBrl: 'R$ 19,90',
        hotmartUrl: 'https://pay.hotmart.com/A108356534I',
        salesPageUrl: 'https://go.hotmart.com/A108356534I',
        productPageUrl: 'https://go.hotmart.com/A108356534I?dp=1',
        affiliateRecruitingUrl: 'https://affiliate.hotmart.com/affiliate-recruiting/view/9871P108356555',
        coverImage: 'assets/img/ebook-pago-negocios.jpg'
      },
      'ia-na-pratica': {
        id: 'ia-na-pratica',
        title: 'IA na Prática',
        subtitle: 'Transforme a Inteligência Artificial no Seu Assistente Pessoal',
        pages: 293,
        promptsCount: 50,
        formats: ['PDF', 'EPUB'],
        bonusTitle: 'Checklist de Segurança e Assistentes (PDF)',
        pricePi: '7.50 π',
        pricePiValue: 7.50,
        priceBrl: 'R$ 47,00',
        checkoutPixCardUrl: 'https://pay.hotmart.com/J108469065H',
        hotmartUrl: 'https://pay.hotmart.com/J108469065H',
        salesPageUrl: 'https://go.hotmart.com/J108469065H',
        productPageUrl: 'https://go.hotmart.com/J108469065H?dp=1',
        affiliateRecruitingUrl: 'https://affiliate.hotmart.com/affiliate-recruiting/view/1605I108469086',
        guaranteeDays: 7,
        guaranteeText: 'Garantia incondicional de 7 dias (art. 49 do CDC)',
        // Amostra web publicada sem cadastro em /amostra-ia-na-pratica e PDF resumido em downloads/IA-na-Pratica-Amostra.pdf
        sampleUrl: 'amostra-ia-na-pratica',
        sampleLabel: 'Ler amostra gratuita (Introdução + 10 Módulos)',
        samplePdfUrl: 'downloads/IA-na-Pratica-Amostra.pdf',
        sampleEnabled: true,
        landingPath: 'ia-na-pratica',
        coverImage: 'assets/img/ebook-ia-na-pratica.png'
      }
    },

    vila: {
      // TODO_CONFIGURAR: manter 'weekly_1' (1 grátis a cada 7 dias) até ativar VILA_FREE_AD_POLICY=active_cap_5_pi na Edge Function pi-payment
      freeAdPolicyMode: 'weekly_1',
      activeCapPiConnected: 5,
      activeCapEmailOnly: 1,
      weeklyFreeLimit: 1
    },

    featuredProduct: {
      id: 'ia-na-pratica',
      title: 'IA na Prática',
      badge: '293 Páginas · PDF + EPUB',
      headline: 'Transforme a Inteligência Artificial no seu assistente pessoal para trabalhar, organizar e proteger seus dados.',
      description: 'Guia prático de 293 páginas com foco em produtividade, automação de negócios, atendimento, conteúdo, organização e um módulo completo de segurança digital com 50 prompts prontos.',
      pricePi: '7.50 π',
      priceBrl: 'R$ 47,00',
      hotmartUrl: 'https://pay.hotmart.com/J108469065H',
      isExclusivePi: false,
      coverImage: 'assets/img/ebook-ia-na-pratica.png',
      benefits: [
        'Produtividade e automação prática no trabalho e em pequenos negócios',
        'Fluxos aplicáveis para atendimento, criação de conteúdo e organização',
        'Módulo completo de segurança digital (proteção de contas, golpes e LGPD)',
        '50 prompts prontos para copiar, adaptar e usar no dia a dia'
      ]
    },

    futureProducts: [
      {
        title: 'Manual Avançado Pi Network',
        badge: 'Em breve',
        description: 'Arquitetura técnica detalhada, operação de nós da rede, contratos inteligentes e ecossistema dApps.'
      },
      {
        title: 'Kit Pi Business',
        badge: 'Em breve',
        description: 'Planilhas prontas de precificação dinâmica, checklists tributários e materiais para balcão de loja.'
      },
      {
        title: 'Templates Comerciais',
        badge: 'Em breve',
        description: 'Identidade visual, banners de redes sociais e placas informativas para estabelecimentos que aceitam Pi.'
      },
      {
        title: 'Materiais Educativos',
        badge: 'Em breve',
        description: 'Trilhas em vídeo e resumos executivos sobre Web3, inteligência artificial e economia descentralizada.'
      }
    ],

    categories: [
      {
        id: 'negocios-pi',
        name: 'Negócios com Pi',
        description: 'Estratégias, modelos de transação e oportunidades comerciais para empreendedores e comerciantes.',
        icon: 'briefcase'
      },
      {
        id: 'ferramentas-apps',
        name: 'Aplicações e Ferramentas',
        description: 'dApps, utilitários de blockchain, calculadoras e rastreadores da rede Pi e Web3.',
        icon: 'tool'
      },
      {
        id: 'conexoes-comunidade',
        name: 'Conexões e Comunidade',
        description: 'Espaço de networking entre pioneiros, grupos regionais e troca de experiências reais.',
        icon: 'users'
      },
      {
        id: 'ideias-inovacao',
        name: 'Ideias e Inovação',
        description: 'Artigos e reflexões sobre inteligência artificial, descentralização e o futuro do trabalho digital.',
        icon: 'sparkles'
      }
    ],

    editorialDisclaimer: 'HOKAGE22B é uma marca pessoal e projeto de conteúdo independente. Não possui vínculo comercial, societário ou de representação oficial com a Pi Core Team, SocialChain Inc. ou qualquer corretora de criptoativos.'
  };

  // Congela o objeto para prevenir modificações acidentais em runtime
  if (Object.freeze) {
    Object.freeze(window.HOKAGE_CONFIG);
  }
})();

