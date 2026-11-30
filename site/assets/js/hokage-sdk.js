/**
 * HOKAGE22B Official JavaScript SDK v2.0 (UMD)
 * Documentação: https://hokage22b.com/construir
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HokageSDK = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var BASE_URL = 'https://yhzoehwkuxteihsnagcj.supabase.co/functions/v1/public-api';
  var APP_NAME = 'hokage-sdk-js/2.0.0';

  function setBaseUrl(url) {
    if (typeof url === 'string' && url.trim()) BASE_URL = url.replace(/\/+$/, '');
  }

  function setAppName(name) {
    if (typeof name === 'string' && name.trim()) APP_NAME = name.trim();
  }

  function buildQuery(params) {
    if (!params) return '';
    var pairs = [];
    Object.keys(params).forEach(function (key) {
      var val = params[key];
      if (val !== undefined && val !== null && val !== '') {
        pairs.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(val)));
      }
    });
    return pairs.length ? '?' + pairs.join('&') : '';
  }

  function normalizeExcludeSocials(raw) {
    if (Array.isArray(raw)) return raw.join(',');
    return raw;
  }

  function request(path, params, fetchOpts) {
    var url = BASE_URL + path + buildQuery(params);
    var opts = Object.assign({ method: 'GET' }, fetchOpts || {});
    opts.headers = Object.assign(
      {
        Accept: 'application/json',
        'X-Hokage-Client': APP_NAME,
      },
      opts.headers || {}
    );
    return fetch(url, opts).then(function (res) {
      return res.json().then(function (json) {
        if (!res.ok || json.ok === false) {
          var err = new Error(json && json.error ? json.error : 'HOKAGE22B API Error');
          err.code = json && json.code ? json.code : 'HTTP_' + res.status;
          err.status = res.status;
          throw err;
        }
        return json;
      });
    });
  }

  function requestRawJson(path) {
    return fetch(BASE_URL + path, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Hokage-Client': APP_NAME,
      },
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP_' + res.status);
      return res.json();
    });
  }

  return {
    version: '2.0.0',
    getBaseUrl: function () {
      return BASE_URL;
    },
    setBaseUrl: setBaseUrl,
    setAppName: setAppName,
    health: function () {
      return request('/v1/health');
    },
    getPassport: function (username, options) {
      var o = options || {};
      return request('/v1/passaportes', {
        u: username,
        include_avatar: o.includeAvatar === false ? 'false' : o.include_avatar,
        exclude_socials: normalizeExcludeSocials(o.excludeSocials || o.exclude_socials),
        exclude_community_links: o.excludeCommunityLinks || o.exclude_community_links ? 'true' : undefined,
      }).then(function (r) {
        return r.data.passport;
      });
    },
    listPassports: function (options) {
      var o = options || {};
      var params = {
        limit: o.limit,
        offset: o.offset,
        tier: o.tier,
        has_map_of_pi: o.hasMapOfPi || o.has_map_of_pi ? '1' : undefined,
        include_avatar: o.includeAvatar === false ? 'false' : o.include_avatar,
        exclude_socials: normalizeExcludeSocials(o.excludeSocials || o.exclude_socials),
        exclude_community_links: o.excludeCommunityLinks || o.exclude_community_links ? 'true' : undefined,
      };
      return request('/v1/passaportes', params).then(function (r) {
        return r.data;
      });
    },
    getMonteHokage: function (options) {
      var o = options || {};
      return request('/v1/monte-hokage', {
        limit: o.limit,
        include_avatar: o.includeAvatar === false ? 'false' : o.include_avatar,
      }).then(function (r) {
        return r.data;
      });
    },
    listVila: function (filters) {
      return request('/v1/vila', filters).then(function (r) {
        return r.data;
      });
    },
    validateWallet: function (address, options) {
      var o = options || {};
      if (String(o.method || 'POST').toUpperCase() === 'GET') {
        return request('/v1/tools/validate-wallet', { address: address }).then(function (r) {
          return r.data;
        });
      }
      return request('/v1/tools/validate-wallet', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: String(address || '') }),
      }).then(function (r) {
        return r.data;
      });
    },
    getPiPrice: function (currency) {
      return request('/v1/tools/pi-price', { currency: currency || 'BRL' }).then(function (r) {
        return r.data;
      });
    },
    convertPrice: function (options) {
      var o = options || {};
      return request('/v1/tools/convert', {
        amount: o.amount,
        from: o.from || 'PI',
        to: o.to || 'BRL',
      }).then(function (r) {
        return r.data;
      });
    },
    getAvatarUrl: function (username) {
      var clean = String(username || '').trim().replace(/^@+/, '').toLowerCase();
      return BASE_URL + '/v1/passaportes/avatar' + buildQuery({ u: clean });
    },
    getBadgeUrl: function (username, options) {
      var o = options || {};
      var clean = String(username || '').trim().replace(/^@+/, '').toLowerCase();
      return (
        BASE_URL +
        '/v1/badge' +
        buildQuery({
          u: clean,
          theme: o.theme || 'dark',
          label: o.label,
        })
      );
    },
    getOpenApiSpec: function () {
      return requestRawJson('/v1/openapi.json');
    },
    getStats: function () {
      return request('/v1/stats').then(function (r) {
        return r.data;
      });
    },
  };
});
