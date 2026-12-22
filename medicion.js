// GA4 se carga únicamente después de aceptar. Sin publicidad ni reproducción de sesiones.
(() => {
  'use strict';
  const id = 'G-T7Z3VDKCRM', key = 'rumbo:preferencias:v1', prefix = 'rumbo-ga4:';
  const legal = location.pathname === '/legal.html';
  const course = x => /^(pnb|per|py|cy|pper)$/.test(x) ? x : '';
  const path = location.pathname.replace(/index\.html$/, '');
  const lifetime = 180 * 86400000;
  let loaded = false, panel, account, expiry;
  function preference() {
    try {
      const p = JSON.parse(localStorage.getItem(key));
      return p && Date.now() < p.time + lifetime ? p : null;
    } catch { return null; }
  }
  function allowed() { return preference()?.yes === true; }
  function clear() {
    window['ga-disable-' + id] = true;
    try {
      sessionStorage.removeItem(prefix+'signup');
      if (!preference()) localStorage.removeItem(key);
      for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
      for (const k of ['_ga', '_ga_' + id.slice(2)]) {
        for (const domain of ['', '; Domain=rumboalexamen.es']) document.cookie = k + '=; Path=/; Max-Age=0' + domain;
      }
    } catch {}
  }
  function gtag() { window.dataLayer.push(arguments); }
  function start() {
    if (loaded || legal || !allowed() || location.hostname !== 'rumboalexamen.es' || location.protocol !== 'https:') return;
    if (location.hash || [...new URLSearchParams(location.search)].some(([k,v])=>
      !(/^utm_(source|medium|campaign|content|term)$/.test(k) && /^[a-z0-9_-]{1,60}$/i.test(v)) &&
      !(k==='curso' && course(v)) &&
      !(k==='desde' && /^(demo-(pnb|per|py|cy|pper)|red-(instagram|tiktok|youtube|facebook))$/.test(v)))) return;
    loaded = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js', new Date());
    let ref = '';
    try { ref = new URL(document.referrer).origin + '/'; } catch {}
    gtag('config', id, {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_expires:15552000, cookie_update:false, page_location:location.origin + path,
      page_referrer:ref, page_title:'Rumbo al Examen ' + path, ignore_referrer:!ref});
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
    gtag('event','page_view',{send_to:id});
    const c = course(path.split('/')[1]);
    if (c) gtag('event','view_course',{course_id:c,send_to:id});
    if (account) invoices(account);
  }
  function sync() {
    clearTimeout(expiry);
    const pref = preference();
    if (pref) expiry = setTimeout(sync, Math.max(1000,Math.min(2147483647,pref.time+lifetime-Date.now())));
    if (!allowed()) {
      clear();
      if (loaded) loaded = false;
    } else start();
    if (panel) panel.hidden = !!preference() || legal;
  }
  function choose(yes) {
    try { localStorage.setItem(key,JSON.stringify({yes,time:Date.now()})); }
    catch { clear(); panel.hidden = true; return; }
    panel.hidden = true;
    sync();
    const status = document.getElementById('estado-cookies');
    if (status) status.textContent = yes ? 'Has aceptado la analítica.' : 'Has rechazado la analítica.';
  }
  function ui() {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      aside{position:fixed;z-index:2147483646;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(490px,calc(100vw - 24px));box-sizing:border-box;max-height:85dvh;overflow:auto;background:#fff;color:#123048;border:1px solid #aac3ce;box-shadow:0 6px 32px #05243b38;padding:18px;border-radius:16px;font:15px/1.45 system-ui;text-align:left}
      strong{font-size:18px}p{margin:6px 0 14px}a{color:#075c70;text-decoration:underline}div{display:flex;gap:10px}
      button{flex:1;background:#0b5265;color:white;font:600 15px system-ui;border:0;border-radius:9px;min-height:44px;cursor:pointer}
      button:focus-visible{outline:3px solid #dc8400;outline-offset:2px}
    </style><aside hidden aria-label="Preferencias de cookies"><strong>¿Aceptas Google Analytics?</strong>
    <p>Si aceptas, Google Analytics usará cookies para medir visitas, registros, pruebas y compras. Puedes estudiar igual si rechazas. Cambia tu decisión en <a href="/legal.html#cookies" target="_blank" rel="noopener">Cookies</a>.</p>
    <div><button>Rechazar</button><button>Aceptar</button></div></aside>`;
    panel = root.querySelector('aside');
    if (!legal && path !== '/') {
      const settings = document.createElement('a');
      settings.href = '/legal.html#cookies';
      settings.textContent = 'Configurar cookies de Google Analytics';
      settings.style.cssText = 'display:block;width:fit-content;margin:10px auto;padding:12px 14px;background:white;border-radius:8px;font:15px/1.45 system-ui;text-align:center';
      root.append(settings);
    }
    root.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(i===1));
    document.getElementById('cambiar-cookies')?.addEventListener('click',()=>{panel.hidden=false;root.querySelector('button').focus()});
    const status = document.getElementById('estado-cookies');
    if (status) status.textContent = !preference() ? 'Sin elección.' : allowed() ? 'Analítica aceptada.' : 'Analítica rechazada.';
    sync();
  }
  window.addEventListener('storage',e=>{if (!e.key || e.key===key) sync()});
  window.addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui);else ui();
  async function digest(text) {
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function once(name, unique, fields) {
    try {
      if (!loaded || window['ga-disable-' + id] || !allowed()) return;
      const k=prefix+await digest(name+unique);
      if (!allowed() || localStorage.getItem(k)) return;
      localStorage.setItem(k,'1');
      gtag('event',name,{...fields,send_to:id});
    } catch {}
  }
  async function invoices(ctx) {
    try {
      if (!loaded || !allowed() || !ctx?.user || !ctx.sb) return;
      const uid=ctx.user.id, marker=prefix+await digest('baseline:'+uid);
      const {data,error}=await ctx.sb.rpc('mis_facturas');
      if (error || !Array.isArray(data) || !allowed() || ctx.user?.id!==uid) return;
      const previous=JSON.parse(localStorage.getItem(marker));
      const rows=await Promise.all(data.filter(f=>f.numero && Number(f.total)>0).map(async f=>({
        tx:await digest('Rumbo:factura:'+f.numero),value:Number(f.total)
      })));
      if (!allowed() || ctx.user?.id!==uid) return;
      const seen=new Set(previous || []);
      for(const row of rows) {
        if(previous && !seen.has(row.tx)) await once('purchase',row.tx,{transaction_id:row.tx,
          currency:'EUR',value:row.value,items:[{item_name:'Acceso a curso',price:row.value,quantity:1}]});
        seen.add(row.tx);
      }
      if(allowed())localStorage.setItem(marker,JSON.stringify([...seen]));
    } catch {}
  }
  window.rumboGA={
    account(ctx){account=ctx;if(ctx)invoices(ctx)},
    pending(){try{if(allowed())sessionStorage.setItem(prefix+'signup',String(Date.now()))}catch{}},
    signup(){try{const k=prefix+'signup',t=sessionStorage.getItem(k);sessionStorage.removeItem(k);if(t&&Date.now()-Number(t)<3600000)once('sign_up',t,{method:'email'})}catch{}},
    trial(c,end){const age=Date.now()+86400000-Date.parse(end);if(course(c)&&Math.abs(age)<60000)once('start_trial',c+end,{course_id:c})},
    request(c,rows){const s=rows?.find(x=>x.curso===c && x.estado==='pendiente');if(course(c)&&s?.creada&&Math.abs(Date.now()-Date.parse(s.creada))<120000)once('request_license',c+s.creada,{course_id:c})}
  };
  start();
})();
