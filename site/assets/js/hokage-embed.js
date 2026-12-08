/**
 * HOKAGE22B Official Passport Embed Widget v2.0
 * Uso básico:
 *   <div data-hokage-passport="hokage22b" data-layout="full" data-theme="auto"></div>
 *   <script src="https://hokage22b.com/assets/js/hokage-embed.js" async></script>
 *
 * Atributos opcionais:
 *   - data-layout: "compact" (padrão) | "card" | "full"
 *   - data-theme:  "dark" (padrão) | "light" | "auto"
 *   - data-hide:   lista separada por vírgula ("whatsapp,wallet,products,bio,socials,avatar")
 *   - data-api-base: URL base alternativa (ex: "https://api.hokage22b.com/v1")
 */
(function () {
  var DEFAULT_API_BASE = 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api/v1';
  var SITE_ORIGIN = 'https://hokage22b.com';

  var HOKAGE_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 2L2 7l10 5 10-5-10-5z"></path>' +
    '<path d="M2 17l10 5 10-5"></path>' +
    '<path d="M2 12l10 5 10-5"></path>' +
    '</svg>';

  var WATERMARK_SVG =
    '<svg class="hk-watermark" viewBox="0 0 120 120" fill="none" aria-hidden="true">' +
    '<circle cx="60" cy="60" r="48" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/>' +
    '<path d="M28 42h64M34 56h52M42 42v42M78 42v42" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="60" cy="60" r="10" stroke="currentColor" stroke-width="1.8"/>' +
    '</svg>';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw) {
    var str = String(raw == null ? '' : raw).trim();
    if (!str) return '';
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(str) && str.indexOf('//') !== 0) {
      var clean = str.replace(/^\.\//, '').replace(/^\/+/, '');
      if (!clean || clean.indexOf('..') !== -1) return '';
      return SITE_ORIGIN + '/' + clean;
    }
    try {
      var u = new URL(str);
      if (u.protocol === 'https:') return u.toString();
      if (u.protocol === 'http:' && (u.hostname === 'hokage22b.com' || u.hostname === 'www.hokage22b.com')) {
        u.protocol = 'https:';
        return u.toString();
      }
      return '';
    } catch (_) {
      return '';
    }
  }

  function isCommunityUrl(url) {
    var lower = String(url || '').toLowerCase();
    return lower.indexOf('chat.whatsapp.com') !== -1 || lower.indexOf('wa.me/') !== -1;
  }

  function tierMeta(tier) {
    if (tier === 'hokage') return { label: 'Hokage', bg: 'rgba(245,158,11,0.16)', fg: '#fbbf24', border: 'rgba(245,158,11,0.38)' };
    if (tier === 'construtor') return { label: 'Construtor', bg: 'rgba(16,185,129,0.16)', fg: '#34d399', border: 'rgba(16,185,129,0.38)' };
    return { label: 'Pioneiro', bg: 'rgba(139,92,246,0.18)', fg: '#c4b5fd', border: 'rgba(139,92,246,0.38)' };
  }

  function resolveTheme(themeAttr) {
    var raw = String(themeAttr || 'dark').trim().toLowerCase();
    if (raw === 'light' || raw === 'dark') return raw;
    if (typeof document !== 'undefined') {
      var root = document.documentElement;
      var body = document.body;
      if ((root && root.classList.contains('dark')) || (body && body.classList.contains('dark'))) return 'dark';
      if ((root && root.classList.contains('light')) || (body && body.classList.contains('light'))) return 'light';
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  }

  function parseHideSet(raw) {
    var set = {};
    String(raw || '')
      .split(',')
      .forEach(function (item) {
        var clean = item.trim().toLowerCase();
        if (clean) set[clean] = true;
      });
    return set;
  }

  function copyToClipboard(text, btn) {
    if (!text) return;
    var done = function () {
      if (!btn) return;
      var original = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', original);
      btn.textContent = '✓ Copiado!';
      btn.classList.add('is-copied');
      setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove('is-copied');
      }, 1800);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      cb();
    } catch (_) {
      /* noop */
    }
  }

  function buildCss(theme) {
    var isLight = theme === 'light';
    var bg = isLight ? '#ffffff' : '#12131c';
    var surface = isLight ? '#f8fafc' : '#181a27';
    var surfaceHover = isLight ? '#f1f5f9' : '#1e2131';
    var fg = isLight ? '#0f172a' : '#f1f5f9';
    var sub = isLight ? '#475569' : '#94a3b8';
    var border = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.10)';
    var skeletonA = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.06)';
    var skeletonB = isLight ? '#f1f5f9' : 'rgba(255,255,255,0.12)';
    var pillBg = isLight ? '#eef2ff' : 'rgba(139,92,246,0.14)';
    var pillFg = isLight ? '#4f46e5' : '#c4b5fd';

    return (
      ':host{display:block;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;}' +
      '*,*::before,*::after{box-sizing:border-box;}' +
      '.hk-card{position:relative;overflow:hidden;background:' + bg + ';color:' + fg + ';border:1px solid ' + border + ';border-radius:16px;padding:16px;max-width:560px;box-shadow:0 8px 28px rgba(0,0,0,0.16);transition:border-color .2s;}' +
      '.hk-card.layout-compact{padding:14px 16px;max-width:420px;border-radius:14px;}' +
      '.hk-card.layout-full{max-width:680px;padding:20px;}' +
      '.hk-watermark{position:absolute;right:-14px;top:-14px;width:118px;height:118px;color:' + (isLight ? 'rgba(139,92,246,0.07)' : 'rgba(245,158,11,0.07)') + ';pointer-events:none;}' +
      '.hk-head{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;}' +
      '.hk-identity{display:flex;align-items:center;gap:12px;min-width:0;}' +
      '.hk-avatar{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid rgba(245,158,11,0.55);background:' + surface + ';flex-shrink:0;}' +
      '.layout-full .hk-avatar{width:56px;height:56px;}' +
      '.hk-avatar-fallback{width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;color:#fff;background:linear-gradient(135deg,#8b5cf6,#f59e0b);border:2px solid rgba(245,158,11,0.55);flex-shrink:0;}' +
      '.layout-full .hk-avatar-fallback{width:56px;height:56px;font-size:20px;}' +
      '.hk-brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;min-width:0;}' +
      '.hk-logo{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#8b5cf6,#f59e0b);display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;}' +
      '.hk-title-col{min-width:0;}' +
      '.hk-handle{font-size:16px;font-weight:800;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.hk-subline{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px;font-size:11.5px;color:' + sub + ';}' +
      '.hk-verified{display:inline-flex;align-items:center;gap:3px;color:#10b981;font-weight:700;}' +
      '.hk-tier{font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap;flex-shrink:0;}' +
      '.hk-bio{position:relative;z-index:1;margin:8px 0 12px;font-size:13.2px;line-height:1.5;color:' + sub + ';}' +
      '.hk-socials{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;}' +
      '.hk-social-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;font-size:11.5px;font-weight:600;text-decoration:none;background:' + pillBg + ';color:' + pillFg + ';border:1px solid ' + border + ';transition:background .15s;}' +
      '.hk-social-pill:hover{background:' + surfaceHover + ';}' +
      '.hk-wallet-bar{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:' + surface + ';border:1px solid ' + border + ';margin-bottom:12px;font-size:12px;}' +
      '.hk-wallet-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:' + sub + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.hk-copy-btn{border:1px solid ' + border + ';background:' + bg + ';color:' + fg + ';font-size:11px;font-weight:700;padding:4px 9px;border-radius:7px;cursor:pointer;flex-shrink:0;transition:all .15s;}' +
      '.hk-copy-btn:hover{border-color:#8b5cf6;}' +
      '.hk-copy-btn.is-copied{background:rgba(16,185,129,0.16);color:#10b981;border-color:rgba(16,185,129,0.45);}' +
      '.hk-products-title{position:relative;z-index:1;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:' + sub + ';margin:14px 0 8px;}' +
      '.hk-products-grid{position:relative;z-index:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-bottom:14px;}' +
      '.hk-product{display:flex;flex-direction:column;background:' + surface + ';border:1px solid ' + border + ';border-radius:12px;overflow:hidden;transition:transform .15s,border-color .15s;}' +
      '.hk-product:hover{border-color:rgba(139,92,246,0.45);}' +
      '.hk-product-cover{width:100%;aspect-ratio:16/9;object-fit:cover;background:' + skeletonA + ';display:block;}' +
      '.hk-product-body{padding:10px;display:flex;flex-direction:column;gap:5px;flex:1;}' +
      '.hk-product-badge{display:inline-block;align-self:flex-start;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(245,158,11,0.15);color:#f59e0b;}' +
      '.hk-product-title{font-size:13px;font-weight:700;line-height:1.3;color:' + fg + ';}' +
      '.hk-product-desc{font-size:11.5px;line-height:1.4;color:' + sub + ';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}' +
      '.hk-product-foot{margin-top:auto;padding-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '.hk-price-pi{font-weight:800;font-size:13px;color:#f59e0b;}' +
      '.hk-price-fiat{font-size:11px;color:' + sub + ';margin-left:4px;}' +
      '.hk-product-cta{font-size:11px;font-weight:700;color:#8b5cf6;text-decoration:none;white-space:nowrap;}' +
      '.hk-product-cta:hover{text-decoration:underline;}' +
      '.hk-foot{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid ' + border + ';font-size:12px;}' +
      '.hk-meta-pill{color:' + sub + ';font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;}' +
      '.hk-cta{color:#8b5cf6;font-weight:700;text-decoration:none;white-space:nowrap;}' +
      '.hk-cta:hover{text-decoration:underline;}' +
      '.hk-skel{background:linear-gradient(90deg,' + skeletonA + ' 25%,' + skeletonB + ' 50%,' + skeletonA + ' 75%);background-size:200% 100%;animation:hk-shimmer 1.3s infinite;border-radius:8px;}' +
      '@keyframes hk-shimmer{0%{background-position:200% 0;}100%{background-position:-200% 0;}}' +
      '@media(max-width:440px){.hk-card.layout-full{padding:14px;}.hk-products-grid{grid-template-columns:1fr;}}'
    );
  }

  function renderSkeleton(shadow, layout, theme) {
    var isFull = layout === 'full';
    var rows = isFull
      ? '<div class="hk-skel" style="height:44px;margin-bottom:10px;"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;"><div class="hk-skel" style="height:120px;"></div><div class="hk-skel" style="height:120px;"></div></div>'
      : '<div class="hk-skel" style="height:14px;width:85%;margin-bottom:8px;"></div><div class="hk-skel" style="height:14px;width:60%;"></div>';

    shadow.innerHTML =
      '<style>' + buildCss(theme) + '</style>' +
      '<div class="hk-card layout-' + esc(layout) + '" aria-busy="true">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">' +
      '<div class="hk-skel" style="width:40px;height:40px;border-radius:50%;"></div>' +
      '<div style="flex:1;"><div class="hk-skel" style="height:14px;width:130px;margin-bottom:6px;"></div><div class="hk-skel" style="height:10px;width:90px;"></div></div>' +
      '</div>' +
      rows +
      '</div>';
  }

  function renderSocialsHtml(p, hideSet) {
    if (hideSet.socials) return '';
    var items = [];
    var mUrl = safeUrl(p.map_of_pi_url);
    if (mUrl && !hideSet.map_of_pi) items.push({ label: 'Map of Pi', url: mUrl });

    var s = p.socials || {};
    var waUrl = safeUrl(s.whatsapp_url);
    if (waUrl && !hideSet.whatsapp && !isCommunityUrl(waUrl)) {
      items.push({ label: 'WhatsApp', url: waUrl });
    } else if (waUrl && !hideSet.whatsapp && !hideSet.community) {
      items.push({ label: 'WhatsApp', url: waUrl });
    }
    var ytUrl = safeUrl(s.youtube_url);
    if (ytUrl && !hideSet.youtube) items.push({ label: 'YouTube', url: ytUrl });
    var twUrl = safeUrl(s.twitter_url);
    if (twUrl && !hideSet.twitter) items.push({ label: 'X / Twitter', url: twUrl });
    var igUrl = safeUrl(s.instagram_url);
    if (igUrl && !hideSet.instagram) items.push({ label: 'Instagram', url: igUrl });

    if (!items.length) return '';
    return (
      '<div class="hk-socials">' +
      items
        .map(function (it) {
          return (
            '<a class="hk-social-pill" href="' +
            esc(it.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(it.label) +
            ' ↗</a>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderProductsHtml(p, hideSet) {
    if (hideSet.products) return '';
    var rawList = Array.isArray(p.products) ? p.products : [];
    var filtered = rawList.filter(function (item) {
      if (!item || !item.title) return false;
      if (hideSet.whatsapp && isCommunityUrl(item.link)) return false;
      return true;
    });
    if (!filtered.length) return '';

    return (
      '<div class="hk-products-title">Vitrine Oficial (' + filtered.length + ')</div>' +
      '<div class="hk-products-grid">' +
      filtered
        .slice(0, 6)
        .map(function (prod) {
          var cover = safeUrl(prod.image_url);
          var link = safeUrl(prod.link);
          var pricePi = prod.price_pi != null && prod.price_pi !== '' ? String(prod.price_pi) : (prod.price || '');
          var piFormatted = pricePi ? (String(pricePi).indexOf('π') === -1 ? 'π ' + pricePi : String(pricePi)) : '';
          var fiat = prod.price_fiat ? String(prod.price_fiat) : '';

          return (
            '<article class="hk-product">' +
            (cover
              ? '<img class="hk-product-cover" src="' + esc(cover) + '" alt="' + esc(prod.title) + '" loading="lazy" />'
              : '') +
            '<div class="hk-product-body">' +
            (prod.badge ? '<span class="hk-product-badge">' + esc(prod.badge) + '</span>' : '') +
            '<div class="hk-product-title">' + esc(prod.title) + '</div>' +
            (prod.description ? '<div class="hk-product-desc">' + esc(prod.description) + '</div>' : '') +
            '<div class="hk-product-foot">' +
            '<div>' +
            (piFormatted ? '<span class="hk-price-pi">' + esc(piFormatted) + '</span>' : '') +
            (fiat ? '<span class="hk-price-fiat">' + esc(fiat) + '</span>' : '') +
            '</div>' +
            (link
              ? '<a class="hk-product-cta" href="' +
                esc(link) +
                '" target="_blank" rel="noopener noreferrer">' +
                esc(prod.cta || 'Acessar') +
                ' ↗</a>'
              : '') +
            '</div>' +
            '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderWidget(host, passport, handle, opts) {
    var shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
    var layout = opts.layout;
    var theme = opts.theme;
    var hideSet = opts.hideSet;
    var css = buildCss(theme);

    if (!passport) {
      shadow.innerHTML =
        '<style>' + css + '</style>' +
        '<div class="hk-card layout-' + esc(layout) + '">' +
        '<div class="hk-head">' +
        '<div class="hk-brand"><div class="hk-logo">' + HOKAGE_SVG + '</div><span>@' + esc(handle) + '</span></div>' +
        '<span class="hk-tier" style="background:rgba(148,163,184,0.16);color:#94a3b8;border:1px solid rgba(148,163,184,0.3);">Não encontrado</span>' +
        '</div>' +
        '<div class="hk-foot"><span class="hk-meta-pill">HOKAGE22B Passaporte</span>' +
        '<a class="hk-cta" href="https://hokage22b.com/" target="_blank" rel="noopener noreferrer">Explorar Portal ↗</a>' +
        '</div></div>';
      return;
    }

    var tm = tierMeta(passport.journey_tier);
    var safeProfile = safeUrl(passport.profile_url) || (SITE_ORIGIN + '/pioneiro?u=' + encodeURIComponent(passport.username || handle));
    var wallet = passport.wallet_address ? String(passport.wallet_address) : '';
    var walletShort = wallet ? wallet.slice(0, 6) + '...' + wallet.slice(-4) : 'Carteira não vinculada';

    if (layout === 'compact') {
      var shortBio = passport.bio ? String(passport.bio).slice(0, 110) + (String(passport.bio).length > 110 ? '…' : '') : 'Pioneiro verificado no ecossistema HOKAGE22B.';
      shadow.innerHTML =
        '<style>' + css + '</style>' +
        '<div class="hk-card layout-compact">' +
        '<div class="hk-head">' +
        '<div class="hk-brand"><div class="hk-logo">' + HOKAGE_SVG + '</div><span>' + esc(passport.handle) + '</span></div>' +
        '<span class="hk-tier" style="background:' + tm.bg + ';color:' + tm.fg + ';border:1px solid ' + tm.border + ';">' + esc(tm.label) + '</span>' +
        '</div>' +
        (!hideSet.bio ? '<p class="hk-bio">' + esc(shortBio) + '</p>' : '') +
        '<div class="hk-foot">' +
        (!hideSet.wallet ? '<span class="hk-meta-pill">Pi ' + esc(walletShort) + '</span>' : '<span class="hk-meta-pill">Passaporte Hokage</span>') +
        '<a class="hk-cta" href="' + esc(safeProfile) + '" target="_blank" rel="noopener noreferrer">Ver Passaporte ↗</a>' +
        '</div>' +
        '</div>';
      return;
    }

    var avatarUrl = !hideSet.avatar ? safeUrl(passport.avatar_image_url || passport.avatar_url) : '';
    var initial = esc((passport.username || handle || 'H').charAt(0).toUpperCase());
    var avatarHtml = avatarUrl
      ? '<img class="hk-avatar" src="' + esc(avatarUrl) + '" alt="' + esc(passport.handle) + '" loading="lazy" />'
      : '<div class="hk-avatar-fallback" aria-hidden="true">' + initial + '</div>';

    var verifiedHtml = passport.is_pi_verified !== false
      ? '<span class="hk-verified" title="Identidade Pi verificada">✓ Pi Verificado</span>'
      : '';

    var bioHtml = !hideSet.bio
      ? '<p class="hk-bio">' + esc(passport.bio || 'Pioneiro ativo no ecossistema HOKAGE22B.') + '</p>'
      : '';

    var walletHtml = !hideSet.wallet && wallet
      ? '<div class="hk-wallet-bar"><span class="hk-wallet-code" title="' + esc(wallet) + '">Pi Wallet: ' + esc(walletShort) + '</span>' +
        '<button type="button" class="hk-copy-btn" data-copy-wallet="1">Copiar Pi</button></div>'
      : '';

    var socialsHtml = renderSocialsHtml(passport, hideSet);
    var productsHtml = layout === 'full' ? renderProductsHtml(passport, hideSet) : '';

    shadow.innerHTML =
      '<style>' + css + '</style>' +
      '<div class="hk-card layout-' + esc(layout) + '">' +
      WATERMARK_SVG +
      '<div class="hk-head">' +
      '<div class="hk-identity">' +
      avatarHtml +
      '<div class="hk-title-col">' +
      '<div class="hk-handle">' + esc(passport.handle) + '</div>' +
      '<div class="hk-subline">' + verifiedHtml + '<span>• Rep ' + esc(passport.reputation_score || 50) + '</span></div>' +
      '</div>' +
      '</div>' +
      '<span class="hk-tier" style="background:' + tm.bg + ';color:' + tm.fg + ';border:1px solid ' + tm.border + ';">' + esc(tm.label) + '</span>' +
      '</div>' +
      bioHtml +
      socialsHtml +
      walletHtml +
      productsHtml +
      '<div class="hk-foot">' +
      '<span class="hk-meta-pill">' + esc(passport.level_name || 'Passaporte HOKAGE22B') + '</span>' +
      '<a class="hk-cta" href="' + esc(safeProfile) + '" target="_blank" rel="noopener noreferrer">Abrir Passaporte ↗</a>' +
      '</div>' +
      '</div>';

    var copyBtn = shadow.querySelector('[data-copy-wallet="1"]');
    if (copyBtn && wallet) {
      copyBtn.addEventListener('click', function () {
        copyToClipboard(wallet, copyBtn);
      });
    }

    var imgEl = shadow.querySelector('.hk-avatar');
    if (imgEl) {
      imgEl.addEventListener('error', function () {
        var fb = document.createElement('div');
        fb.className = 'hk-avatar-fallback';
        fb.setAttribute('aria-hidden', 'true');
        fb.textContent = (passport.username || handle || 'H').charAt(0).toUpperCase();
        imgEl.replaceWith(fb);
      });
    }
  }

  function mountElement(el, forceReload) {
    var handle = String(el.getAttribute('data-hokage-passport') || '').trim().replace(/^@+/, '').toLowerCase();
    if (!handle) return;

    var rawLayout = String(el.getAttribute('data-layout') || 'compact').trim().toLowerCase();
    var layout = rawLayout === 'full' || rawLayout === 'card' ? rawLayout : 'compact';
    var rawTheme = String(el.getAttribute('data-theme') || 'dark').trim().toLowerCase();
    var theme = resolveTheme(rawTheme);
    var hideAttr = String(el.getAttribute('data-hide') || '');
    var hideSet = parseHideSet(hideAttr);
    var apiBase = String(el.getAttribute('data-api-base') || DEFAULT_API_BASE).replace(/\/+$/, '');

    var sig = [handle, layout, rawTheme, theme, hideAttr, apiBase].join('|');
    if (!forceReload && el.dataset.hokageSig === sig) return;
    el.dataset.hokageSig = sig;
    el.dataset.hokageMounted = '1';

    var shadow = el.shadowRoot || el.attachShadow({ mode: 'open' });
    renderSkeleton(shadow, layout, theme);

    var qs = 'u=' + encodeURIComponent(handle) + '&include_avatar=false';
    if (hideSet.whatsapp) {
      qs += '&exclude_socials=whatsapp&exclude_community_links=true';
    }

    fetch(apiBase + '/passaportes?' + qs, { method: 'GET' })
      .then(function (r) {
        return r.json();
      })
      .then(function (json) {
        if (el.dataset.hokageSig !== sig) return;
        var p = json && json.ok && json.data && json.data.passport ? json.data.passport : null;
        renderWidget(el, p, handle, { layout: layout, theme: theme, hideSet: hideSet });
      })
      .catch(function () {
        if (el.dataset.hokageSig !== sig) return;
        renderWidget(el, null, handle, { layout: layout, theme: theme, hideSet: hideSet });
      });
  }

  function mountAll(forceReload) {
    var nodes = document.querySelectorAll('[data-hokage-passport]');
    nodes.forEach(function (el) {
      mountElement(el, Boolean(forceReload));
    });
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onThemeChange = function () {
        document.querySelectorAll('[data-hokage-passport][data-theme="auto"]').forEach(function (el) {
          mountElement(el, true);
        });
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onThemeChange);
    } catch (_) {
      /* ignore */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      mountAll(false);
    });
  } else {
    mountAll(false);
  }

  window.HokageEmbed = {
    version: '2.0.0',
    mountAll: mountAll,
    mountElement: mountElement,
  };
})();
