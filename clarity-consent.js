(() => {
  'use strict';
  const key = 'rumbo.clarity.v1';
  const host = location.hostname;
  if (host !== 'rumboalexamen.es' || document.getElementById('rumbo-privacy')) return;
  const legal = location.pathname === '/legal.html';
  const read = () => {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && item.until > Date.now() && typeof item.allow === 'boolean') return item;
    } catch {}
    return null;
  };
  const existing = read();
  const box = document.createElement('div');
  box.id = 'rumbo-privacy';
  const root = box.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host{display:block;color:#102f47;font:15px/1.45 system-ui,sans-serif}
      aside{position:fixed;inset:auto 12px 12px;max-width:570px;margin:auto;background:white;border:1px solid #c6d6de;border-radius:16px;padding:18px;box-shadow:0 6px 32px #082a4733;z-index:2147483640;max-height:70vh;overflow:auto;text-align:left}
      p{margin:6px 0 14px}a,button{color:#07566b}
      div{display:flex;gap:10px;flex-wrap:wrap}
      button{cursor:pointer;font:inherit;border:0;background:white;min-height:44px;text-decoration:underline}
      div button{flex:1;background:#07566b;color:white;border-radius:10px;text-decoration:none;padding:9px;font-weight:600}
      #manage{display:block;margin:10px auto;padding:0 14px;border-radius:8px}
      [hidden]{display:none!important}
    </style>
    <button id="manage">Configurar cookies de Microsoft Clarity</button>
    <aside role="region" aria-label="Analítica opcional" hidden>
      <strong>¿Nos ayudas a mejorar las guías?</strong>
      <p>Si aceptas, Microsoft Clarity usará cookies y grabará tus interacciones en las páginas públicas de cursos, guías y exámenes para analizar cómo se usan. Puedes cambiar de opinión en «Configurar cookies de Microsoft Clarity» al pie. <a href="/legal.html#cookies" target="_blank" rel="noopener">Más información</a></p>
      <div><button id="no">Rechazar</button><button id="yes">Aceptar</button></div>
    </aside>`;
  const el = s => root.querySelector(s);
  const panel = el('aside');
  panel.hidden = true;
  const anchor = document.querySelector('#cookies');
  if (legal && anchor) anchor.append(box);
  else document.body.append(box);
  el('#manage').onclick = () => { panel.hidden = false; el('#no').focus(); };
  let active = false;
  function signal(allow) {
    window.clarity('consentv2', {analytics_Storage:allow?'granted':'denied',ad_Storage:'denied'});
  }
  function stop() {
    try { if (window.clarity) signal(false); } catch {}
    for (const name of ['_clck','_clsk']) {
      document.cookie = name+'=; Max-Age=0; Path=/';
      document.cookie = name+'=; Max-Age=0; Path=/; Domain='+host;
    }
    if (active) location.reload();
  }
  function start(item) {
    if (legal || active || location.search || location.hash || window.clarity) return;
    active = true;
    window.clarity = function(){ (window.clarity.q ||= []).push(arguments); };
    signal(true);
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/zx5ldixeda';
    document.head.append(script);
    const expire = () => {
      const remaining = item.until - Date.now();
      if (remaining <= 0) stop();
      else setTimeout(expire, Math.min(remaining, 2147483647));
    };
    expire();
  }
  function choose(allow) {
    const item = {allow, until:Date.now()+180*86400000};
    try { localStorage.setItem(key,JSON.stringify(item)); } catch {}
    panel.hidden = true;
    if (allow) start(item); else stop();
  }
  el('#yes').onclick = () => choose(true);
  el('#no').onclick = () => choose(false);
  function sync() {
    const item = read();
    if (active && !item?.allow) stop();
    else if (item) { panel.hidden = true; if (item.allow) start(item); }
  }
  window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  if (existing?.allow) start(existing);
})();
