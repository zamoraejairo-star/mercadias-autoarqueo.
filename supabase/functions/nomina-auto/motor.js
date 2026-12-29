// Ejecuta el mismo motor de nómina del panel (nomina.html + recargos.js + nomina-web.js) sin navegador.
// Recibe el HTML y los scripts como texto, un DOM (linkedom) y un cliente de Supabase con permisos de servidor.
// Al terminar, el motor ya guardó desprendibles y disponibles (nom_admin_desp_guardar / nom_admin_disp_guardar).
const RT = globalThis.setTimeout.bind(globalThis), RC = globalThis.clearTimeout.bind(globalThis);
export async function correrMotor({ parseHTML, html, recargos, web, sb, hoyISO, log = () => { } }) {
  const { window: dw, document } = parseHTML(html.replace(/<script[\s\S]*?<\/script>/gi, ''));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  const principal = scripts.sort((a, b) => b.length - a.length)[0];
  const store = {}, ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, clear: () => { for (const k in store) delete store[k]; } };
  const pend = new Set();
  const st = (fn, ms, ...a) => { const t = RT(() => { pend.delete(t); try { fn(...a); } catch (e) { log('error en timer: ' + (e && e.stack || e)); } }, Math.min(ms || 0, 1600)); pend.add(t); return t; };
  const ct = t => { RC(t); pend.delete(t); };
  const window = { addEventListener() { }, removeEventListener() { }, dispatchEvent() { }, postMessage() { } };
  for (const k of ['HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'DocumentFragment', 'Text']) { try { window[k] = dw[k]; } catch (e) { } }
  const g = {
    window, document, self: window, top: window, parent: window, localStorage: ls, sessionStorage: ls, navigator: { userAgent: 'nomina-auto', language: 'es-CO', clipboard: {} },
    location: { href: 'https://local/nomina.html', search: '', hash: '', reload() { } }, history: { replaceState() { }, pushState() { } },
    matchMedia: () => ({ matches: false, addEventListener() { }, addListener() { } }), requestAnimationFrame: f => st(f, 16), cancelAnimationFrame: ct,
    setTimeout: st, clearTimeout: ct, setInterval: () => 0, clearInterval: () => { }, alert() { }, confirm: () => true, prompt: () => null, open: () => null, print() { },
    getComputedStyle: () => ({ getPropertyValue: () => '' }), scrollTo() { }, IntersectionObserver: class { observe() { } disconnect() { } }, ResizeObserver: class { observe() { } disconnect() { } },
    fetch: (...a) => fetch(...a), console: { log() { }, info() { }, warn: (...a) => log('warn ' + a.join(' ')), error: (...a) => log('error ' + a.join(' ')) },
    jspdf: {}, supabase: { createClient: () => sb }
  };
  Object.assign(window, g); window.window = window;
  // Fecha "de hoy" en Bogotá para todo el motor
  const RealDate = Date, offs = hoyISO ? new RealDate(hoyISO + 'T12:00:00-05:00').getTime() - RealDate.now() : 0;
  class FDate extends RealDate { constructor(...a) { a.length ? super(...a) : super(RealDate.now() + offs); } static now() { return RealDate.now() + offs; } }
  g.Date = FDate; window.Date = FDate;
  const nombres = Object.keys(g);
  const codigo = recargos + '\n;var Recargos = window.Recargos;\n' + web + '\n;\n' + principal + '\n;\n;try { render = function () { }; } catch (e) { }\n;return { nomSyncInt: typeof nomSyncInt === "function" ? nomSyncInt : null, listo: () => typeof webPostHecho !== "undefined" && webPostHecho, S: typeof S !== "undefined" ? S : null };';
  const fn = new Function(...nombres, codigo);
  const api = fn(...nombres.map(k => g[k]));
  // Espera a que cargue la nómina y se ejecute nomPost (que programa el guardado)
  const t0 = RealDate.now();
  while (!api.listo() && RealDate.now() - t0 < 25000) await new Promise(r => RT(r, 100));
  if (!api.listo()) throw new Error('La nómina no terminó de cargar');
  await new Promise(r => RT(r, 300));
  // Corre el cálculo y guardado completo (desprendibles + disponible) y espera a que termine
  if (!api.nomSyncInt) throw new Error('No se encontró el motor de cálculo');
  await api.nomSyncInt();
  while (pend.size && RealDate.now() - t0 < 50000) await new Promise(r => RT(r, 100));
  await new Promise(r => RT(r, 1500)); // guardados en curso
  return { empleados: api.S ? (api.S.employees || []).length : 0 };
}
