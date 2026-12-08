/**
 * ============================================================
 * HOKAGE22B.COM — Portal Master Controller (v2.0)
 * ============================================================
 * Gerencia as interações da homepage, formulários reais de captura,
 * download transparente do manual e propostas comerciais.
 */

(function () {
  'use strict';

  function escapeHtml(str) {
    if (window.HokageUtils && typeof window.HokageUtils.escapeHtml === 'function') {
      return window.HokageUtils.escapeHtml(str);
    }
    if (!str || typeof str !== 'string') return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  const cfg = window.HOKAGE_CONFIG || {};

  // ─── 1. Menu Mobile Drawer ─────────────────────────────────
  function closeMobileDrawer() {
    const burger = document.getElementById('portal-burger-btn');
    const drawer = document.getElementById('portal-drawer');
    if (drawer) drawer.classList.remove('active');
    if (burger) {
      burger.setAttribute('aria-expanded', 'false');
      burger.innerHTML = '☰';
    }
    document.body.style.overflow = '';
  }

  function initMobileDrawer() {
    const burger = document.getElementById('portal-burger-btn');
    const drawer = document.getElementById('portal-drawer');
    if (!burger || !drawer || burger.dataset.hkBound) return;
    burger.dataset.hkBound = '1';

    burger.addEventListener('click', function () {
      const isOpen = drawer.classList.contains('active');
      drawer.classList.toggle('active', !isOpen);
      if (!isOpen) drawer.scrollTop = 0;
      burger.setAttribute('aria-expanded', !isOpen);
      burger.innerHTML = isOpen ? '☰' : '✕';
      // Controla a rolagem no body de forma segura
      document.body.style.overflow = isOpen ? '' : 'hidden';
    });

    // Fecha ao clicar em um link interno
    const drawerLinks = drawer.querySelectorAll('a');
    drawerLinks.forEach(function (link) {
      link.addEventListener('click', closeMobileDrawer);
    });

    // Fecha ao clicar fora do drawer
    document.addEventListener('click', function (e) {
      if (drawer.classList.contains('active') && !drawer.contains(e.target) && !burger.contains(e.target)) {
        closeMobileDrawer();
      }
    });

    // Fecha dropdown "Mais" do header na home ao clicar fora ou pressionar Escape
    const homeMore = document.querySelector('details.hk-home-more');
    if (homeMore && !homeMore.dataset.hkMoreBound) {
      homeMore.dataset.hkMoreBound = '1';
      document.addEventListener('click', function (e) {
        if (homeMore.open && !homeMore.contains(e.target)) {
          homeMore.open = false;
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && homeMore.open) {
          homeMore.open = false;
        }
      });
    }
  }

  // ─── 2. Modais (Manual, Proposta Comercial, Parceria) ─────
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  function initModals() {
    // Trata fechamento por botão ✕ e clique no backdrop
    const overlays = document.querySelectorAll('.portal-modal-overlay');
    overlays.forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
          overlay.classList.remove('active');
          overlay.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
        }
      });
    });

    const closeBtns = document.querySelectorAll('.portal-modal-close');
    closeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const modal = btn.closest('.portal-modal-overlay');
        if (modal) {
          modal.classList.remove('active');
          modal.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
        }
      });
    });

    if (!window._hkPortalEscBound) {
      window._hkPortalEscBound = true;
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        let closedAny = false;
        document.querySelectorAll('.portal-modal-overlay.active').forEach(function (modal) {
          modal.classList.remove('active');
          modal.setAttribute('aria-hidden', 'true');
          closedAny = true;
        });
        const drawer = document.getElementById('portal-drawer');
        if (drawer && drawer.classList.contains('active')) {
          closeMobileDrawer();
          closedAny = true;
        }
        if (closedAny) {
          document.body.style.overflow = '';
        }
      });
    }
  }

  // ─── 3. Formulário Real de Newsletter ──────────────────────
  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    const feedback = document.getElementById('newsletter-feedback');
    const submitBtn = document.getElementById('newsletter-submit-btn');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('newsletter-name');
      const emailInput = document.getElementById('newsletter-email');
      const consentInput = document.getElementById('newsletter-consent');
      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim().toLowerCase() : '';

      // Validação básica de e-mail
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Por favor, informe um endereço de e-mail válido.';
        }
        if (emailInput) emailInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Marque a caixa de consentimento para confirmar sua inscrição (LGPD).';
        }
        consentInput.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando…';
      }

      const payload = {
        name: name || 'Leitor HOKAGE22B',
        email: email,
        source: 'newsletter-hokage22b',
        timestamp: new Date().toISOString()
      };

      // 1. Envio para Google Apps Script Webhook
      const sheetsUrl = window.ISAR_GOOGLE_SHEETS_URL || 'https://script.google.com/macros/s/AKfycbznz-l1_Y5VKkBiPuRDT-1CJ-kII1Ll1sZ5P_Lpq7Ezb-ZjXVa8vFVNf1batKL_jlIDzA/exec';
      try {
        fetch(sheetsUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).catch(function (err) {
          console.warn('Google Sheets sync info:', err);
        });
      } catch (_) {}

      // 2. Envio para Supabase
      if (window.IsarDB && window.IsarDB.saveLead) {
        try {
          await window.IsarDB.saveLead(payload);
        } catch (_) {}
      }

      // 3. Salva no localStorage para reconhecer o usuário
      try {
        localStorage.setItem('hokage_subscriber', JSON.stringify(payload));
      } catch (_) {}

      if (feedback) {
        feedback.className = 'newsletter-feedback newsletter-feedback--success';
        feedback.textContent = '✓ Inscrição confirmada com sucesso! Você receberá nossos comunicados editoriais.';
      }

      form.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Inscrito com Sucesso!';
      }
    });
  }

  // ─── 4. Formulário de Parceria / Proposta Comercial ─────────
  function initPartnerProposal() {
    const form = document.getElementById('proposal-form');
    const feedback = document.getElementById('proposal-feedback');
    const submitBtn = document.getElementById('proposal-submit-btn');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const name = (document.getElementById('prop-name') || {}).value || '';
      const email = (document.getElementById('prop-email') || {}).value || '';
      const company = (document.getElementById('prop-company') || {}).value || '';
      const category = (document.getElementById('prop-category') || {}).value || 'Parceria';
      const message = (document.getElementById('prop-message') || {}).value || '';

      const emailClean = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailClean || !emailRegex.test(emailClean) || !message.trim()) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Informe um e-mail válido e uma mensagem sobre a proposta.';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando proposta…';
      }

      const payload = {
        name: name.trim() || company.trim() || 'Parceiro HOKAGE22B',
        email: emailClean,
        company: company,
        category: category,
        message: message,
        source: ('proposta-' + String(category || 'comercial')).slice(0, 60),
        timestamp: new Date().toISOString()
      };

      // Dispara para o webhook
      const sheetsUrl = window.ISAR_GOOGLE_SHEETS_URL || 'https://script.google.com/macros/s/AKfycbznz-l1_Y5VKkBiPuRDT-1CJ-kII1Ll1sZ5P_Lpq7Ezb-ZjXVa8vFVNf1batKL_jlIDzA/exec';
      try {
        fetch(sheetsUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).catch(function () {});
      } catch (_) {}

      if (window.IsarDB && window.IsarDB.saveLead) {
        try {
          await window.IsarDB.saveLead({
            name: payload.name,
            email: payload.email,
            source: payload.source
          });
        } catch (_) {}
      }

      if (feedback) {
        feedback.className = 'newsletter-feedback newsletter-feedback--success';
        feedback.textContent = '✓ Proposta enviada com sucesso! Nossa equipe entrará em contato em até 48 horas.';
      }

      form.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Proposta Enviada';
      }

      setTimeout(function () {
        closeModal('modal-proposta');
        if (submitBtn) submitBtn.textContent = 'Enviar Proposta';
      }, 2500);
    });
  }

  // ─── 5. Formulário de Lista de Espera da Comunidade ────────
  function initCommunityWaitlist() {
    const form = document.getElementById('community-waitlist-form');
    const feedback = document.getElementById('community-waitlist-feedback');
    const submitBtn = document.getElementById('community-waitlist-btn');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const emailInput = document.getElementById('community-email');
      const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!email || !emailRegex.test(email)) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Por favor, informe um endereço de e-mail válido.';
        }
        if (emailInput) emailInput.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Cadastrando…';
      }

      const payload = {
        name: 'Lista Comunidade HOKAGE22B',
        email: email,
        source: 'waitlist-comunidade-propria',
        timestamp: new Date().toISOString()
      };

      const sheetsUrl = window.ISAR_GOOGLE_SHEETS_URL || 'https://script.google.com/macros/s/AKfycbznz-l1_Y5VKkBiPuRDT-1CJ-kII1Ll1sZ5P_Lpq7Ezb-ZjXVa8vFVNf1batKL_jlIDzA/exec';
      try {
        fetch(sheetsUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).catch(function () {});
      } catch (_) {}

      if (window.IsarDB && window.IsarDB.saveLead) {
        try {
          await window.IsarDB.saveLead({
            name: payload.name,
            email: payload.email,
            source: payload.source
          });
        } catch (_) {}
      }

      if (feedback) {
        feedback.className = 'newsletter-feedback newsletter-feedback--success';
        feedback.textContent = '✓ Você está na lista de espera! Notificaremos você em primeira mão.';
      }

      form.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Inscrito na Lista!';
      }
    });
  }

  // ─── 6. Captura de Lead para Desbloqueio do Manual ─────────
  function initManualLeadUnlock() {
    const form = document.getElementById('manual-lead-form');
    const leadBox = document.getElementById('manual-lead-box');
    const dlLinks = document.getElementById('manual-download-links');
    const feedback = document.getElementById('manual-lead-feedback');
    const submitBtn = document.getElementById('manual-lead-btn');

    // Se o usuário já desbloqueou anteriormente, mostra direto os links
    try {
      const unlocked = localStorage.getItem('hokage_lead_unlocked');
      if (unlocked && leadBox && dlLinks) {
        leadBox.style.display = 'none';
        dlLinks.style.display = 'block';
      }
    } catch (_) {}

    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('manual-lead-name');
      const emailInput = document.getElementById('manual-lead-email');
      const consentInput = document.getElementById('manual-lead-consent');

      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim().toLowerCase() : '';

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Por favor, informe um endereço de e-mail válido.';
        }
        if (emailInput) emailInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        if (feedback) {
          feedback.className = 'newsletter-feedback newsletter-feedback--error';
          feedback.textContent = 'Por favor, confirme a caixinha de consentimento para prosseguir.';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Liberando seu download…';
      }

      const payload = {
        name: name || 'Leitor do Manual',
        email: email,
        source: 'manual-pi-download',
        timestamp: new Date().toISOString()
      };

      // 1. Envia para Google Sheets
      const sheetsUrl = window.ISAR_GOOGLE_SHEETS_URL || 'https://script.google.com/macros/s/AKfycbznz-l1_Y5VKkBiPuRDT-1CJ-kII1Ll1sZ5P_Lpq7Ezb-ZjXVa8vFVNf1batKL_jlIDzA/exec';
      try {
        fetch(sheetsUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).catch(function () {});
      } catch (_) {}

      // 2. Salva no Supabase se disponível
      if (window.IsarDB && window.IsarDB.saveLead) {
        try {
          await window.IsarDB.saveLead(payload);
        } catch (_) {}
      }

      // 3. Salva desbloqueio no localStorage
      try {
        localStorage.setItem('hokage_lead_unlocked', 'true');
        localStorage.setItem('hokage_subscriber', JSON.stringify(payload));
      } catch (_) {}

      // 4. Transição visual: oculta formulário e exibe botões de download
      if (leadBox && dlLinks) {
        leadBox.style.display = 'none';
        dlLinks.style.display = 'block';
      }

      // 5. Inicia o download do PDF automaticamente
      const pdfBtn = document.getElementById('btn-dl-pdf');
      if (pdfBtn) {
        setTimeout(function () {
          pdfBtn.click();
        }, 800);
      }
    });
  }

  // ─── 7. Pagamento do E-book via Pi Browser ────────────────
  function payEbookWithPi(productId) {
    const prodKey = productId === 'ia-na-pratica' ? 'ia-na-pratica' : 'pi-para-seu-negocio';
    const productsCfg = (window.HOKAGE_CONFIG && window.HOKAGE_CONFIG.products) || {};
    const prod = productsCfg[prodKey] || {
      pricePiValue: prodKey === 'ia-na-pratica' ? 7.5 : 3.14,
      title: prodKey === 'ia-na-pratica' ? 'IA na Prática' : 'Pi para seu negócio'
    };

    if (
      window.HokagePi &&
      typeof window.HokagePi.requestPiPayment === 'function' &&
      typeof window.HokagePi.isPiBrowser === 'function' &&
      window.HokagePi.isPiBrowser()
    ) {
      window.HokagePi.requestPiPayment({
        amount: prod.pricePiValue,
        memo: 'HOKAGE22B E-book: ' + prod.title,
        metadata: { type: 'ebook', productId: prodKey },
        onSuccess: function () {
          if (typeof window.HokagePi.syncOwnedEbooksUi === 'function') {
            window.HokagePi.syncOwnedEbooksUi();
          }
          const box = document.getElementById('pi-owned-library-' + prodKey);
          if (box) {
            box.style.display = 'block';
            box.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        },
        onError: function () {}
      });
      return;
    }

    openModal('modal-pagamento-pi');
  }

  // ─── 8. Prévia Ao Vivo da Vila na Home (Somente Dados Reais) ─
  function formatHomeCountry(code) {
    const c = String(code || '').trim().toUpperCase();
    if (!c || c === 'GLOBAL') return 'Online / Global';
    const names = { BR: 'Brasil', US: 'EUA', PT: 'Portugal', ES: 'Espanha', NG: 'Nigéria', PH: 'Filipinas', VN: 'Vietnã', IN: 'Índia', EU: 'Europa' };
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

  const HOME_VILA_CACHE_KEY = 'hk_home_vila_cache_v1';
  const HOME_VILA_CACHE_TTL_MS = 10 * 60 * 1000;

  function getHomeVilaSkeletonHtml() {
    const skelCard =
      '<div class="hk-vila-skeleton" aria-hidden="true">' +
        '<div class="hk-skel-media"></div>' +
        '<div class="hk-skel-line" style="width:58%"></div>' +
        '<div class="hk-skel-line" style="width:86%;height:18px"></div>' +
        '<div class="hk-skel-line" style="width:94%"></div>' +
        '<div class="hk-skel-line" style="width:72%;margin-top:auto"></div>' +
      '</div>';
    return '<div role="status" aria-label="Carregando ofertas recentes de A Vila" style="display:contents">' + skelCard + skelCard + skelCard + '</div>';
  }

  function renderHomeVilaData(grid, vilaItems, passItems, statsData) {
    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    const sellerByHandle = Object.create(null);
    (passItems || []).forEach(function (prof) {
      const h = String((prof && prof.username) || '').replace(/^@+/, '').toLowerCase();
      if (h) sellerByHandle[h] = prof;
    });

    const statsStrip = document.getElementById('home-real-stats');
    if (statsStrip && (statsData || (vilaItems && vilaItems.length > 0))) {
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
      (vilaItems || []).forEach(function (ad) {
        const cat = String((ad && ad.category) || '').trim().toLowerCase();
        if (cat) uniqueCats.add(cat);
      });
      if (uniqueCats.size > 0) {
        parts.push('<span>🏷️ <strong>' + uniqueCats.size + '</strong> ' + (uniqueCats.size === 1 ? 'categoria ativa' : 'categorias ativas') + '</span>');
      }
      if (parts.length) {
        statsStrip.innerHTML = parts.join('<span aria-hidden="true" style="opacity:0.4">·</span>');
        statsStrip.style.display = 'flex';
      }
    }

    const seenTitles = new Set();
    (vilaItems || []).forEach(function (ad) {
      const rawAuthor = (ad.author && typeof ad.author === 'object')
        ? (ad.author.handle || ad.author.username || '')
        : (ad.author || ad.author_username || '');
      const s = String(rawAuthor).replace(/^@+/, '').toLowerCase();
      const t = String(ad.title || '').trim().toLowerCase();
      if (s && t) seenTitles.add(s + '::' + t);
    });

    const vitrineItems = [];
    (passItems || []).forEach(function (prof) {
      const handle = String((prof && prof.username) || '').replace(/^@+/, '').toLowerCase();
      if (!handle || !Array.isArray(prof.products)) return;
      let countForSeller = 0;
      prof.products.forEach(function (prod) {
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
          title: title,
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
      grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:34px 20px;border-radius:16px;background:rgba(255,255,255,0.03);border:1px solid rgba(245,158,11,0.28)">' +
          '<div style="font-size:2rem;margin-bottom:8px">🏘️</div>' +
          '<h3 style="color:#fff;margin:0 0 6px;font-size:1.1rem">Ainda não há ofertas ativas publicadas</h3>' +
          '<p style="color:var(--text-secondary);font-size:0.88rem;max-width:480px;margin:0 auto 14px">Seja um dos primeiros vendedores a cadastrar um produto ou serviço em A Vila.</p>' +
          '<a href="mural?publish=1" data-track="view_offers_click" class="portal-btn portal-btn--amber portal-btn--sm">📢 Publicar primeira oferta</a>' +
        '</div>';
      return;
    }

    const maxItems = Math.max(1, parseInt(grid.getAttribute('data-limit') || '6', 10) || 6);
    grid.innerHTML = items.slice(0, maxItems).map(function (ad) {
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
              : (curr === 'BRL' ? esc('R$ ' + n.toFixed(2).replace('.', ',')) : esc((curr === 'USD' ? 'US$ ' : (curr === 'EUR' ? '€ ' : curr + ' ')) + n.toFixed(2)));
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
    }).join('');
  }

  async function initHomeVilaLivePreview(options) {
    const grid = document.getElementById('home-vila-live-grid');
    if (!grid) return;

    const forceRetry = Boolean(options && options.forceRetry);
    if (forceRetry) {
      grid.innerHTML = getHomeVilaSkeletonHtml();
    } else if (!grid.querySelector('.pioneer-card')) {
      try {
        const cachedRaw = localStorage.getItem(HOME_VILA_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && cached.ts && (Date.now() - cached.ts) < HOME_VILA_CACHE_TTL_MS && Array.isArray(cached.vilaItems)) {
            renderHomeVilaData(grid, cached.vilaItems, cached.passItems || [], cached.statsData || null);
          }
        }
      } catch (_) {}
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;
    const reqOpts = controller ? { signal: controller.signal } : {};

    try {
      let responsesPromise = null;
      if (!forceRetry && window.__HK_HOME_PREFETCH) {
        responsesPromise = window.__HK_HOME_PREFETCH;
        window.__HK_HOME_PREFETCH = null;
      } else {
        responsesPromise = Promise.all([
          fetch('https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/vila?limit=10', reqOpts),
          fetch('https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/passaportes?limit=25&include_avatar=false', reqOpts).catch(function () { return null; }),
          fetch('https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/stats', reqOpts).catch(function () { return null; })
        ]);
      }

      const [vilaRes, passRes, statsRes] = await responsesPromise;
      if (timeoutId) clearTimeout(timeoutId);

      if (!vilaRes || !vilaRes.ok) {
        throw new Error('HTTP_' + (vilaRes ? vilaRes.status : 'NETWORK'));
      }

      const json = await vilaRes.json().catch(function () { return null; });
      if (!json || json.ok === false) {
        throw new Error('API_ERROR');
      }

      const vilaItems = (json.data && Array.isArray(json.data.items))
        ? json.data.items
        : (Array.isArray(json.items) ? json.items : []);

      let passItems = [];
      if (passRes && passRes.ok) {
        const passJson = await passRes.json().catch(function () { return {}; });
        passItems = (passJson && passJson.data && Array.isArray(passJson.data.items))
          ? passJson.data.items
          : (Array.isArray(passJson.items) ? passJson.items : []);
      }

      let statsData = null;
      if (statsRes && statsRes.ok) {
        const statsJson = await statsRes.json().catch(function () { return {}; });
        if (statsJson && statsJson.ok !== false && statsJson.data) statsData = statsJson.data;
      }

      try {
        localStorage.setItem(HOME_VILA_CACHE_KEY, JSON.stringify({
          ts: Date.now(),
          vilaItems: vilaItems,
          passItems: passItems,
          statsData: statsData
        }));
      } catch (_) {}

      renderHomeVilaData(grid, vilaItems, passItems, statsData);
    } catch (_) {
      if (timeoutId) clearTimeout(timeoutId);
      if (grid.querySelector('.pioneer-card')) {
        return;
      }
      grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:28px 16px;border-radius:16px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.12)">' +
          '<p style="color:var(--text-secondary);margin:0 0 12px;font-size:0.9rem">Não foi possível carregar as ofertas agora.</p>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
            '<button type="button" onclick="window.HokagePortal && window.HokagePortal.reloadHomeVila()" class="portal-btn portal-btn--outline portal-btn--sm">↻ Tentar novamente</button>' +
            '<a href="mural" data-track="view_offers_click" class="portal-btn portal-btn--amber portal-btn--sm">🏘️ Abrir A Vila →</a>' +
          '</div>' +
        '</div>';
    }
  }

  // ─── 8B. Prévia Ao Vivo do Hokage Business (Inerte se ausente, sem mock) ────────
  async function initHomeBusinessPreview() {
    const grid = document.getElementById('home-business-live-grid');
    if (!grid) return;

    const apiUrl = (cfg.businessApiUrl || 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/business-api') + '?action=list';
    let rows = [];
    try {
      const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const json = await res.json().catch(function () { return {}; });
        rows = (json && json.data && Array.isArray(json.data.businesses)) ? json.data.businesses : [];
      }
    } catch (_) {}

    if (!rows.length) {
      grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:22px 16px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.1)">' +
          '<p style="color:var(--text-secondary);margin:0 0 10px;font-size:0.88rem">Nenhum negócio listado no momento.</p>' +
          '<a href="business" class="portal-btn portal-btn--outline portal-btn--sm">Explorar Hokage Business →</a>' +
        '</div>';
      return;
    }

    const cardsHtml = rows.slice(0, 2).map(function (b) {
      const name = escapeHtml(String(b.name || 'Negócio Hokage Business'));
      const tagline = escapeHtml(String(b.tagline || b.utility_summary || 'Negócio com utilidade comercial na rede Pi.').slice(0, 120));
      const assetCode = escapeHtml(String(b.asset_code || 'TOKEN').toUpperCase());
      const netLabel = String(b.token_network || 'testnet').toLowerCase() === 'mainnet' ? 'Mainnet' : 'Testnet';
      const rawOwner = String(b.owner_username || '').replace(/^@+/, '');
      const ownerEsc = escapeHtml(rawOwner || 'pioneiro');

      return (
        '<article style="background:rgba(18,22,26,0.92);border:1px solid rgba(16,185,129,0.3);border-radius:16px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
              '<span style="font-size:0.7rem;font-weight:800;color:#6ee7b7;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.28);padding:2px 8px;border-radius:999px">$' + assetCode + ' · ' + escapeHtml(netLabel) + '</span>' +
            '</div>' +
            '<h4 style="margin:0 0 4px;font-size:1rem;font-weight:800;color:#fff">' + name + '</h4>' +
            '<p style="font-size:0.8rem;color:var(--text-secondary);margin:0;line-height:1.45">' + tagline + '</p>' +
          '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(255,255,255,0.07)">' +
            '<span style="font-size:0.76rem;color:#a1a1aa">@' + ownerEsc + '</span>' +
            '<a href="business" class="portal-btn portal-btn--outline portal-btn--sm" style="border-color:rgba(16,185,129,0.45);color:#6ee7b7;text-decoration:none">Ver Benefícios →</a>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    grid.innerHTML = cardsHtml;
  }

  // ─── 8C. Prévia Ao Vivo de Passaportes & Diretório (se houver container) ─
  async function initHomePioneersPreview() {
    const grid = document.getElementById('home-pioneers-live-grid');
    if (!grid) return;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    try {
      const res = await fetch('https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1/passaportes?limit=6&include_avatar=false');
      const json = await res.json().catch(function () { return {}; });
      const items = (json && json.data && Array.isArray(json.data.items))
        ? json.data.items
        : (Array.isArray(json.items) ? json.items : []);

      const maxItems = Math.max(1, parseInt(grid.getAttribute('data-limit') || '5', 10) || 5);
      const cardsHtml = items.slice(0, maxItems).map(function (p) {
        const cleanHandle = String(p.username || p.handle || 'pioneiro').replace(/^@+/, '');
        const initial = esc(cleanHandle.charAt(0).toUpperCase() || 'P');
        const safeAvatar = (p.avatar_image_url && /^https:\/\//i.test(p.avatar_image_url)) ? esc(p.avatar_image_url) : '';
        const bio = esc(String(p.bio || 'Passaporte Hokage na comunidade HOKAGE22B.').slice(0, 110));
        const verifiedPill = resolveSellerVerificationBadge(p);
        const avatarHtml = safeAvatar
          ? '<img src="' + safeAvatar + '" alt="@' + esc(cleanHandle) + '" style="width:100%;height:100%;object-fit:cover" loading="lazy" />'
          : '<span style="font-size:1.1rem;font-weight:800;color:#fff">' + initial + '</span>';

        return (
          '<article style="background:rgba(20,20,28,0.88);border:1px solid rgba(139,92,246,0.28);border-radius:16px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px">' +
            '<div style="display:flex;align-items:center;gap:12px;min-width:0">' +
              '<div style="width:48px;height:48px;border-radius:50%;overflow:hidden;background:#1a0533;border:2px solid rgba(139,92,246,0.45);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + avatarHtml + '</div>' +
              '<div style="min-width:0;flex:1">' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                  '<strong class="notranslate" translate="no" style="color:#fff;font-size:0.95rem">@' + esc(cleanHandle) + '</strong>' +
                  verifiedPill +
                '</div>' +
                '<p style="font-size:0.8rem;color:var(--text-secondary);margin:4px 0 0;line-height:1.4">' + bio + '</p>' +
              '</div>' +
            '</div>' +
            '<a href="pioneiro?u=' + encodeURIComponent(cleanHandle) + '" class="portal-btn portal-btn--outline portal-btn--sm" style="justify-content:center;text-decoration:none">Ver Passaporte Hokage ↗</a>' +
          '</article>'
        );
      }).join('');

      grid.innerHTML = cardsHtml || '';
    } catch (_) {
      grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:24px 16px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.1)">' +
          '<p style="color:var(--text-secondary);margin:0 0 12px;font-size:0.9rem">Consulte os perfis no diretório de Passaportes Hokage.</p>' +
          '<a href="pioneiro?explorar=1" class="portal-btn portal-btn--primary portal-btn--sm">🌐 Explorar Passaportes →</a>' +
        '</div>';
    }
  }

  // ─── 9. Inicialização ──────────────────────────────────────
  function init() {
    initMobileDrawer();
    initModals();
    initNewsletter();
    initPartnerProposal();
    initCommunityWaitlist();
    initManualLeadUnlock();
    initHomeVilaLivePreview();
    initHomeBusinessPreview();
    initHomePioneersPreview();
  }

  window.HokagePortal = {
    init: init,
    openModal: openModal,
    closeModal: closeModal,
    closeMobileDrawer: closeMobileDrawer,
    payEbookWithPi: payEbookWithPi,
    reloadHomeVila: function () { return initHomeVilaLivePreview({ forceRetry: true }); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

