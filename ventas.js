/* =====================================================================
   VENTAS · Dashboard de inteligencia comercial (panel administrativo)
   Fuente única: la venta total registrada en cada arqueo (por caja y día).
   No atribuye ventas a empleados ni toma movimientos de caja como ventas.
   Usa las utilidades globales del panel: $, COP, esc, rpc, E, abrirModal, cerrarModal, toast, irTab.
   ===================================================================== */
(() => {
  const V = {
    tab: 'resumen', emp: '', caja: '', per: 'mes', desde: '', hasta: '', cmp: 'anterior', modoGraf: 'barras', calModo: 'valor',
    rk: { modo: 'total', k: 'venta', dir: -1 }, cmpEquiv: true, cajaA: '', cajaB: '',
    rows: [], rango: '', metas: [], cargando: false, act: null
  };
  try { Object.assign(V, JSON.parse(localStorage.getItem('ventas_f') || '{}'), { rows: [], rango: '', metas: [], cargando: false }); } catch (e) { }
  const guardar = () => { try { const { tab, emp, caja, per, desde, hasta, cmp, modoGraf, calModo, cmpEquiv } = V; localStorage.setItem('ventas_f', JSON.stringify({ tab, emp, caja, per, desde, hasta, cmp, modoGraf, calModo, cmpEquiv })); } catch (e) { } };

  // ---------- utilidades ----------
  const DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], DIA3 = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const pd = d => new Date(d + 'T12:00:00'), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const add = (d, n) => { const x = pd(d); x.setDate(x.getDate() + n); return iso(x); };
  const addM = (d, n) => { const x = pd(d), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); const ult = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(day, ult)); return iso(x); };
  const finMes = d => { const x = pd(d); return iso(new Date(x.getFullYear(), x.getMonth() + 1, 0)); };
  const dias = (a, b) => Math.round((pd(b) - pd(a)) / 864e5) + 1;
  const ddmm = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const fcorta = d => +d.slice(8, 10) + ' ' + MES[+d.slice(5, 7) - 1].slice(0, 3);
  const flarga = d => DIA[pd(d).getDay()] + ' ' + +d.slice(8, 10) + ' de ' + MES[+d.slice(5, 7) - 1] + ' de ' + d.slice(0, 4);
  const M = n => { n = Number(n) || 0; const a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1e9 ? (a / 1e9).toFixed(1).replace('.', ',') + ' mil M' : a >= 1e6 ? (a / 1e6).toFixed(1).replace('.', ',') + ' M' : a >= 1e3 ? Math.round(a / 1e3) + ' k' : Math.round(a)); };
  const pct = (a, b) => b ? (a - b) / b * 100 : null;
  const fpct = p => p == null ? '—' : (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p).toFixed(1).replace('.', ',') + ' %';
  const cpct = p => p == null ? 'var(--gris)' : p >= 0 ? 'var(--verde)' : 'var(--rojo)';
  const sum = a => a.reduce((s, x) => s + x, 0), mean = a => a.length ? sum(a) / a.length : 0;
  const quant = (a, q) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); };
  const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const hoy = () => E.hoy;
  const empNom = id => (E.empresas.find(e => e.id === id) || {}).nombre || '—';
  const info = (t) => `<button type="button" class="vinfo" data-vinfo="${esc(t)}" title="${esc(t)}" aria-label="Cómo se calcula">ⓘ</button>`;

  // ---------- periodos ----------
  const PERS = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['sem', 'Semana actual'], ['semant', 'Semana anterior'], ['mes', 'Mes actual'], ['mesant', 'Mes anterior'], ['tri', 'Trimestre'], ['sems', 'Semestre'], ['anio', 'Año'], ['otro', 'Personalizado']];
  function rangoPer() {
    const h = hoy(), dw = (pd(h).getDay() + 6) % 7, lun = add(h, -dw), m0 = h.slice(0, 8) + '01', mo = +h.slice(5, 7);
    switch (V.per) {
      case 'hoy': return [h, h]; case 'ayer': return [add(h, -1), add(h, -1)];
      case 'sem': return [lun, add(lun, 6)]; case 'semant': return [add(lun, -7), add(lun, -1)];
      case 'mes': return [m0, finMes(h)]; case 'mesant': { const a = addM(m0, -1); return [a, finMes(a)]; }
      case 'tri': { const q = h.slice(0, 5) + String(Math.floor((mo - 1) / 3) * 3 + 1).padStart(2, '0') + '-01'; return [q, finMes(addM(q, 2))]; }
      case 'sems': { const s = h.slice(0, 5) + (mo <= 6 ? '01' : '07') + '-01'; return [s, finMes(addM(s, 5))]; }
      case 'anio': return [h.slice(0, 4) + '-01-01', h.slice(0, 4) + '-12-31'];
      default: return [V.desde || m0, V.hasta || h];
    }
  }
  // Periodo de comparación: el anterior de igual duración, o el mismo del año anterior. "Equivalente" corta a los días ya transcurridos.
  function rangoCmp(d, h) {
    const n = dias(d, h), mesCompleto = d.slice(8) === '01' && h === finMes(d);
    let a, b;
    if (V.cmp === 'anioant') { a = addM(d, -12); b = addM(h, -12); }
    else if (mesCompleto) { a = addM(d, -1); b = finMes(a); }
    else { a = add(d, -n); b = add(d, -1); }
    if (V.cmpEquiv && h > hoy() && d <= hoy()) { const t = dias(d, hoy()); b = add(a, t - 1); }
    return [a, b];
  }
  function moverPer(dir) {
    const [d, h] = rangoPer(), n = dias(d, h), mes = d.slice(8) === '01' && h === finMes(d);
    let nd, nh;
    if (mes) { const k = V.per === 'tri' ? 3 : V.per === 'sems' ? 6 : V.per === 'anio' ? 12 : Math.round(dias(d, h) / 30) || 1; nd = addM(d, dir * k); nh = finMes(addM(nd, k - 1)); }
    else { nd = add(d, dir * n); nh = add(h, dir * n); }
    V.per = 'otro'; V.desde = nd; V.hasta = nh; guardar(); cargar();
  }

  // ---------- datos ----------
  const filtra = (r) => (!V.emp || r.empresa_id === V.emp) && (!V.caja || r.usuario_id === V.caja);
  const conVenta = r => Number(r.venta) > 0 && !r.sin_venta;
  function serie(d, h, rows) {
    // Venta por día del rango. null = sin arqueos con venta registrados (no es $0); undefined = día futuro
    const m = {}; rows.forEach(r => { if (r.fecha >= d && r.fecha <= h && conVenta(r)) m[r.fecha] = (m[r.fecha] || 0) + Number(r.venta); });
    // Hoy sin arqueos todavía cuenta como día en curso (no como día sin registro)
    const out = []; for (let x = d; x <= h; x = add(x, 1)) out.push({ f: x, v: x > hoy() || (x === hoy() && m[x] == null) ? undefined : (m[x] ?? null) });
    return out;
  }
  async function cargar(forzar) {
    const [d, h] = rangoPer(), [cd] = rangoCmp(d, h), y0 = h.slice(0, 4) + '-01-01', desde = [cd, y0, add(d, -60)].sort()[0], k = desde + '|' + h;
    $('vCont').innerHTML = skeleton();
    try {
      if (forzar || V.rango !== k) { V.rows = await rpc('ventas_admin', { p_desde: desde, p_hasta: h }); V.rango = k; }
      if (forzar || !V.metasOk) { V.metas = await rpc('ventas_metas'); V.metasOk = true; }
      V.act = new Date();
    } catch (e) { $('vCont').innerHTML = `<div class="card error">No se pudo cargar: ${esc(e.message)} <button class="btn peq sec" id="vReint">Reintentar</button></div>`; $('vReint').onclick = () => cargar(true); return; }
    pintar();
  }
  const skeleton = () => `<div class="vk">${'<div class="vsk"></div>'.repeat(6)}</div><div class="vsk" style="height:260px;margin-top:12px"></div>`;

  // ---------- metas ----------
  const metaDe = (tipo, empresa, caja) => { const L = V.metas.filter(m => m.tipo === tipo && Number(m.valor) > 0 && (caja ? m.usuario_id === caja : !m.usuario_id) && (!empresa || m.empresa_id === empresa)); return L.length ? sum(L.map(m => Number(m.valor))) : null; };
  function metaPeriodo(d, h) {
    // Meta del periodo filtrado: mensual si el periodo es un mes; si no, la diaria × días; si no hay diaria, la mensual prorrateada
    const empresas = V.emp ? [V.emp] : E.empresas.map(e => e.id);
    if (V.caja) { const mm = metaDe('mensual', null, V.caja); return mm ? mm * dias(d, h) / 30.4 : null; }
    const mes = d.slice(8) === '01' && h === finMes(d) && d.slice(0, 7) === h.slice(0, 7);
    let t = 0, hay = false;
    empresas.forEach(e => {
      const mm = metaDe('mensual', e), md = metaDe('diaria', e), ma = metaDe('anual', e), ms = metaDe('semanal', e);
      let v = null;
      if (mes && mm) v = mm; else if (md) v = md * dias(d, h); else if (ms) v = ms * dias(d, h) / 7; else if (mm) v = mm * dias(d, h) / new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate(); else if (ma) v = ma * dias(d, h) / 365;
      if (v != null) { t += v; hay = true; }
    });
    return hay ? t : null;
  }

  // ---------- cálculo central ----------
  function calc() {
    const [d, h] = rangoPer(), [cd, ch] = rangoCmp(d, h), R = V.rows.filter(filtra);
    const S = serie(d, h, R), C = serie(cd, ch, R);
    const pas = S.filter(x => x.v !== undefined), conD = pas.filter(x => x.v != null), vals = conD.map(x => x.v);
    const tot = sum(vals), totC = sum(C.filter(x => x.v != null).map(x => x.v)), hayC = C.some(x => x.v != null);
    const mejor = conD.reduce((m, x) => !m || x.v > m.v ? x : m, null), peor = conD.reduce((m, x) => !m || x.v < m.v ? x : m, null);
    const fut = S.filter(x => x.v === undefined).length, sinReg = pas.filter(x => x.v == null).map(x => x.f);
    const y0 = h.slice(0, 4) + '-01-01', acumY = sum(R.filter(r => r.fecha >= y0 && r.fecha <= (h < hoy() ? h : hoy()) && conVenta(r)).map(r => Number(r.venta)));
    // Proyección: días futuros del periodo con escenarios por percentiles; "probable" ajustado por día de la semana si hay ≥2 datos por día
    const hist = serie(add(d, -56), add(d, -1), R).filter(x => x.v != null).concat(conD);
    const porDow = {}; hist.forEach(x => { const w = pd(x.f).getDay(); (porDow[w] = porDow[w] || []).push(x.v); });
    const futuros = S.filter(x => x.v === undefined).map(x => x.f), base = vals.length ? vals : hist.map(x => x.v);
    const okDow = [0, 1, 2, 3, 4, 5, 6].every(w => (porDow[w] || []).length >= 2);
    const prob = tot + sum(futuros.map(f => okDow ? mean(porDow[pd(f).getDay()]) : mean(base)));
    const esc3 = [tot + futuros.length * quant(base, .25), prob, tot + futuros.length * quant(base, .75)].sort((a, b) => a - b), cons = esc3[0], opt = esc3[2];
    const meta = metaPeriodo(d, h);
    return { d, h, cd, ch, R, S, C, conD, vals, tot, totC, hayC, mejor, peor, fut, sinReg, acumY, prom: mean(vals), med: quant(vals, .5), proy: { cons, prob: esc3[1], opt, okDow, futuros: futuros.length, base: base.length }, meta, porDow };
  }

  // ---------- pintar ----------
  function pintar() {
    const [d, h] = rangoPer(), cajas = E.usuarios_pos.filter(u => !V.emp || u.empresa_id === V.emp);
    if (V.caja && !cajas.some(u => u.id === V.caja)) V.caja = '';
    $('vFiltros').innerHTML = `
      <div class="vbar">
        <div class="chips">${[['', 'Todas'], ...E.empresas.map(e => [e.id, e.nombre])].map(([id, n]) => `<button class="chip ${V.emp === id ? 'on' : ''}" data-vemp="${id}">${esc(n)}</button>`).join('')}</div>
        <select id="vCaja" style="width:auto"><option value="">Todas las cajas</option>${cajas.map(u => `<option value="${u.id}" ${V.caja === u.id ? 'selected' : ''}>${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</option>`).join('')}</select>
        <select id="vPer" style="width:auto">${PERS.map(([k, n]) => `<option value="${k}" ${V.per === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <span class="vrng"><button class="btn peq sec" id="vAnt" aria-label="Periodo anterior">‹</button><input type="date" id="vD" value="${d}"><span>–</span><input type="date" id="vH" value="${h}"><button class="btn peq sec" id="vSig" aria-label="Periodo siguiente">›</button></span>
        <select id="vCmp" style="width:auto" title="Periodo con el que se compara"><option value="anterior" ${V.cmp === 'anterior' ? 'selected' : ''}>vs. periodo anterior</option><option value="anioant" ${V.cmp === 'anioant' ? 'selected' : ''}>vs. mismo periodo año anterior</option></select>
        <label class="check" style="margin:0" title="Si el periodo está en curso, compara la misma cantidad de días transcurridos"><input type="checkbox" id="vEq" ${V.cmpEquiv ? 'checked' : ''}> Días equivalentes</label>
        <span class="vbtns"><button class="btn peq sec" id="vReset" title="Restablecer filtros">↺</button><button class="btn peq sec" id="vRef" title="Actualizar">⟳</button><button class="btn peq sec" id="vFull" title="Pantalla completa">⛶</button>
          <span class="vexp"><button class="btn peq" id="vExp">⬇ Exportar ▾</button><span class="vmenu hidden" id="vExpM"><button data-vexp="xlsx">Excel (.xlsx)</button><button data-vexp="pdf">PDF ejecutivo</button><button data-vexp="png">Imagen PNG (WhatsApp)</button><button data-vexp="csv">CSV</button></span></span></span>
      </div>
      <div class="vtabs">${[['resumen', 'Resumen ejecutivo'], ['dia', 'Por día'], ['caja', 'Por caja'], ['semana', 'Análisis semanal'], ['comp', 'Comparativos'], ['metas', 'Metas y proyecciones'], ['intel', 'Inteligencia comercial']].map(([k, n]) => `<button class="${V.tab === k ? 'on' : ''}" data-vtab="${k}">${n}</button>`).join('')}</div>
      ${filtrosActivos()}`;
    enlazarFiltros();
    const c = calc();
    const T = { resumen: tabResumen, dia: tabDia, caja: tabCaja, semana: tabSemana, comp: tabComp, metas: tabMetas, intel: tabIntel }[V.tab] || tabResumen;
    $('vCont').innerHTML = T(c) + `<p class="muted" style="font-size:12px;margin:10px 2px">Fuente: venta total registrada en los arqueos · Periodo ${ddmm(c.d)} – ${ddmm(c.h)} · comparado con ${ddmm(c.cd)} – ${ddmm(c.ch)} · Actualizado ${V.act ? V.act.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }) : ''}</p>`;
    enlazarContenido(c);
  }
  function filtrosActivos() {
    const L = [];
    if (V.emp) L.push(['emp', 'Empresa: ' + empNom(V.emp)]);
    if (V.caja) { const u = E.usuarios_pos.find(x => x.id === V.caja); L.push(['caja', 'Caja: ' + (u ? u.nombre : '')]); }
    return L.length ? `<div class="vact">Filtros activos: ${L.map(([k, t]) => `<span class="vtag">${esc(t)} <button data-vquitar="${k}" aria-label="Quitar">✕</button></span>`).join('')}</div>` : '';
  }
  function enlazarFiltros() {
    const F = $('vFiltros');
    F.querySelectorAll('[data-vemp]').forEach(b => b.onclick = () => { V.emp = b.dataset.vemp; V.caja = ''; guardar(); pintar(); });
    F.querySelectorAll('[data-vtab]').forEach(b => b.onclick = () => { V.tab = b.dataset.vtab; guardar(); pintar(); });
    F.querySelectorAll('[data-vquitar]').forEach(b => b.onclick = () => { if (b.dataset.vquitar === 'emp') { V.emp = ''; V.caja = ''; } else V.caja = ''; guardar(); pintar(); });
    $('vCaja').onchange = () => { V.caja = $('vCaja').value; guardar(); pintar(); };
    $('vPer').onchange = () => { V.per = $('vPer').value; if (V.per === 'otro') { const [d, h] = rangoPer(); V.desde = d; V.hasta = h; } guardar(); cargar(); };
    $('vD').onchange = $('vH').onchange = () => { V.per = 'otro'; V.desde = $('vD').value; V.hasta = $('vH').value; if (V.desde > V.hasta) { toast('La fecha inicial es mayor que la final'); return; } guardar(); cargar(); };
    $('vAnt').onclick = () => moverPer(-1); $('vSig').onclick = () => moverPer(1);
    $('vCmp').onchange = () => { V.cmp = $('vCmp').value; guardar(); cargar(); };
    $('vEq').onchange = () => { V.cmpEquiv = $('vEq').checked; guardar(); cargar(); };
    $('vReset').onclick = () => { Object.assign(V, { emp: '', caja: '', per: 'mes', cmp: 'anterior', cmpEquiv: true }); guardar(); cargar(); };
    $('vRef').onclick = () => cargar(true);
    $('vFull').onclick = () => { const el = $('tVentas'); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle('vfull')); else el.classList.toggle('vfull'); };
    $('vExp').onclick = e => { e.stopPropagation(); $('vExpM').classList.toggle('hidden'); };
    F.querySelectorAll('[data-vexp]').forEach(b => b.onclick = () => { $('vExpM').classList.add('hidden'); exportar(b.dataset.vexp); });
  }
  document.addEventListener('click', () => { const m = $('vExpM'); if (m) m.classList.add('hidden'); });

  // ---------- componentes ----------
  const kpi = (t, v, sub, nota, extra) => `<div class="vkpi${extra && extra.dest ? ' dest' : ''}"${extra && extra.act ? ` data-vact="${extra.act}" style="cursor:pointer"` : ''}><div class="vkt">${t} ${info(nota)}</div><div class="vkv">${v}</div>${sub ? `<div class="vks">${sub}</div>` : ''}</div>`;
  function kpis(c) {
    const vp = c.hayC ? pct(c.tot, c.totC) : null, dt = c.S.filter(x => x.v !== undefined).length;
    const sinDatos = '<span class="muted" style="font-size:15px">Sin datos disponibles</span>';
    const mesEnCurso = c.d.slice(8) === '01' && c.h === finMes(c.d) && c.h >= hoy() && c.d <= hoy();
    const cumpl = c.meta ? c.tot / c.meta * 100 : null;
    return `<div class="vk">
      ${kpi('Ventas del periodo', c.conD.length ? COP(c.tot) : sinDatos, c.hayC ? `<b style="color:${cpct(vp)}">${fpct(vp)}</b> vs. periodo de comparación` : 'Sin periodo anterior con datos', 'Suma de la venta total registrada en los arqueos del periodo, con los filtros aplicados.', { dest: 1 })}
      ${kpi('Periodo de comparación', c.hayC ? COP(c.totC) : sinDatos, c.hayC ? `Diferencia: <b style="color:${cpct(vp)}">${c.tot - c.totC >= 0 ? '+' : ''}${COP(c.tot - c.totC)}</b>` : ddmm(c.cd) + ' – ' + ddmm(c.ch), 'Venta del periodo con el que se compara (anterior de igual duración o mismo periodo del año anterior). Con "días equivalentes", un periodo en curso se compara contra la misma cantidad de días.')}
      ${kpi('Promedio diario', c.vals.length ? COP(c.prom) : sinDatos, c.vals.length ? 'Mediana: ' + COP(c.med) : '', 'Venta total ÷ días con arqueos registrados. La mediana es el valor del día del medio: menos sensible a días extraordinarios.')}
      ${kpi('Mejor día', c.mejor ? COP(c.mejor.v) : sinDatos, c.mejor ? fcorta(c.mejor.f) + ' · ' + DIA[pd(c.mejor.f).getDay()] + (c.peor && c.peor !== c.mejor ? `<br>Menor: ${fcorta(c.peor.f)} · ${COP(c.peor.v)}` : '') : '', 'Día con mayor y con menor venta entre los días con arqueos registrados.', c.mejor ? { act: 'dia:' + c.mejor.f } : null)}
      ${kpi('Días con arqueos', c.conD.length + ' / ' + dt, c.sinReg.length ? `<span style="color:#b54708">${c.sinReg.length} día${c.sinReg.length > 1 ? 's' : ''} sin registro</span>` : (c.fut ? c.fut + ' días por transcurrir' : 'Periodo completo'), 'Días con al menos un arqueo con venta, frente a los días ya transcurridos del periodo. Los días sin registro no se cuentan como $0.')}
      ${kpi('Proyección de cierre', mesEnCurso || c.fut ? (c.proy.base ? COP(c.proy.prob) : sinDatos) : COP(c.tot), mesEnCurso || c.fut ? `Rango: ${M(c.proy.cons)} – ${M(c.proy.opt)}` : 'Periodo cerrado', 'Probable: venta actual + promedio de los días que faltan' + ' (ajustado por día de la semana cuando hay al menos 2 registros de cada día). Conservador y optimista usan los percentiles 25 y 75 de la venta diaria. Es una estimación, no un resultado garantizado.')}
      ${kpi('Cumplimiento de meta', cumpl == null ? '<span class="muted" style="font-size:15px">Sin meta</span>' : cumpl.toFixed(1).replace('.', ',') + ' %', cumpl == null ? '<button class="btn peq sec" style="margin-top:4px" data-vact="metas">Configurar metas</button>' : `Meta ${COP(c.meta)} · ${c.tot >= c.meta ? 'cumplida' : 'faltan ' + COP(c.meta - c.tot)}`, 'Venta del periodo ÷ meta del periodo (mensual si el periodo es un mes; si no, diaria × días o la mensual prorrateada).')}
      ${kpi('Acumulado del año', COP(c.acumY), 'Desde el 1 de enero de ' + c.h.slice(0, 4), 'Venta registrada en arqueos desde el 1 de enero hasta el final del periodo (o hasta hoy).')}
    </div>`;
  }

  // Gráfico principal (SVG propio): barras / línea / área / acumulado, promedio, meta diaria, comparación, media móvil 7 días
  function grafico(c, alto = 300) {
    const S = c.S, n = S.length; if (!n) return '<p class="muted">Sin datos.</p>';
    const W = Math.max(640, n * 26), H = alto, L = 64, B = 34, T = 14, iw = W - L - 12, ih = H - T - B;
    const acum = V.modoGraf === 'acum'; let run = 0, runC = 0;
    const ys = S.map(x => { if (acum) { run += x.v || 0; return x.v === undefined ? null : run; } return x.v ?? null; });
    const Cs = c.C.map(x => { if (acum) { runC += x.v || 0; return x.v === undefined ? null : runC; } return x.v ?? null; });
    const ma = S.map((x, i) => { const w = S.slice(Math.max(0, i - 6), i + 1).filter(z => z.v != null); return x.v === undefined || w.length < 3 ? null : mean(w.map(z => z.v)); });
    const metaD = c.meta ? c.meta / n : null;
    const max = Math.max(1, ...ys.filter(v => v != null), ...Cs.filter(v => v != null), acum ? (c.meta || 0) : (metaD || 0)) * 1.08;
    const X = i => L + (i + .5) * iw / n, Y = v => T + ih - v / max * ih, bw = Math.max(3, iw / n * .62);
    const ticks = [0, .25, .5, .75, 1].map(k => max * k);
    let g = ticks.map(t => `<line x1="${L}" x2="${W - 12}" y1="${Y(t)}" y2="${Y(t)}" class="vgl"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" class="vax">${M(t)}</text>`).join('');
    const path = arr => arr.map((v, i) => v == null ? null : [X(i), Y(v)]).reduce((s, p, i, a) => p ? s + (a[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) : s, '');
    if (V.modoGraf === 'barras' && !acum) g += S.map((x, i) => x.v == null ? '' : `<rect x="${X(i) - bw / 2}" y="${Y(x.v)}" width="${bw}" height="${Math.max(1, ih - (Y(x.v) - T))}" rx="2" class="vbar-r${c.mejor && x.f === c.mejor.f ? ' best' : c.peor && x.f === c.peor.f && c.conD.length > 2 ? ' worst' : ''}"/>`).join('');
    else { const p = path(ys); if (V.modoGraf === 'area' || acum) { const pts = ys.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (pts.length) g += `<path d="M${pts[0][0]} ${T + ih} ${pts.map(q => 'L' + q[0] + ' ' + q[1]).join(' ')} L${pts[pts.length - 1][0]} ${T + ih}Z" class="varea"/>`; } g += `<path d="${p}" class="vline"/>`; g += S.map((x, i) => ys[i] == null ? '' : `<circle cx="${X(i)}" cy="${Y(ys[i])}" r="${c.mejor && x.f === c.mejor.f && !acum ? 5 : 3}" class="vdot${c.mejor && x.f === c.mejor.f && !acum ? ' best' : ''}"/>`).join(''); }
    if (c.hayC) g += `<path d="${path(Cs.slice(0, n))}" class="vcmp"/>`;
    if (!acum) { g += `<path d="${path(ma)}" class="vma"/>`; if (c.vals.length) g += `<line x1="${L}" x2="${W - 12}" y1="${Y(c.prom)}" y2="${Y(c.prom)}" class="vprom"/>`; if (metaD) g += `<line x1="${L}" x2="${W - 12}" y1="${Y(metaD)}" y2="${Y(metaD)}" class="vmeta"/>`; }
    else if (c.meta) g += `<line x1="${L}" x2="${W - 12}" y1="${Y(c.meta)}" y2="${Y(c.meta)}" class="vmeta"/>`;
    const paso = Math.ceil(n / 16);
    g += S.map((x, i) => i % paso ? '' : `<text x="${X(i)}" y="${H - 12}" text-anchor="middle" class="vax">${n > 45 ? fcorta(x.f) : +x.f.slice(8)}</text>`).join('');
    g += S.map((x, i) => `<rect x="${L + i * iw / n}" y="${T}" width="${iw / n}" height="${ih}" fill="transparent" data-vdia="${x.f}" data-vi="${i}" style="cursor:${x.v != null ? 'pointer' : 'default'}"/>`).join('');
    const ley = `<div class="vley"><span><i class="lb"></i>${acum ? 'Acumulado' : 'Ventas'}</span>${!acum && c.vals.length ? '<span><i class="lp"></i>Promedio diario</span>' : ''}${!acum ? '<span><i class="lm7"></i>Promedio móvil 7 días</span>' : ''}${c.hayC ? '<span><i class="lc"></i>Periodo de comparación</span>' : ''}${c.meta ? '<span><i class="lme"></i>Meta' + (acum ? '' : ' diaria') + '</span>' : ''}<span><i class="lbe"></i>Mejor día</span></div>`;
    return `${ley}<div class="vsvgw"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="vsvg" data-vgraf="1">${g}</svg><div class="vtip hidden" id="vTip"></div></div>`;
  }
  const selModo = () => `<span class="vseg">${[['barras', '▮ Barras'], ['linea', '╱ Línea'], ['area', '◭ Área'], ['acum', '∑ Acumulado']].map(([k, n]) => `<button class="${V.modoGraf === k ? 'on' : ''}" data-vmodo="${k}">${n}</button>`).join('')}</span>`;

  // Agregados por caja (para el ranking)
  function porCaja(c) {
    const out = {};
    c.R.filter(r => r.fecha >= c.d && r.fecha <= c.h && conVenta(r)).forEach(r => { const k = r.usuario_id || r.empresa_id; const o = out[k] = out[k] || { k, uid: r.usuario_id, caja: r.caja, emp: r.empresa_id, dias: {}, venta: 0 }; o.dias[r.fecha] = (o.dias[r.fecha] || 0) + Number(r.venta); o.venta += Number(r.venta); });
    const prev = {}; c.R.filter(r => r.fecha >= c.cd && r.fecha <= c.ch && conVenta(r)).forEach(r => { const k = r.usuario_id || r.empresa_id; prev[k] = (prev[k] || 0) + Number(r.venta); });
    const L = Object.values(out).map(o => { const v = Object.values(o.dias); return { ...o, n: v.length, prom: mean(v), max: Math.max(...v), min: Math.min(...v), part: c.tot ? o.venta / c.tot * 100 : 0, prev: prev[o.k] ?? null, crec: prev[o.k] ? pct(o.venta, prev[o.k]) : null }; });
    return L;
  }
  function ranking(c, compacto) {
    const L = porCaja(c), m = V.rk.modo, key = m === 'prod' ? 'prom' : m === 'part' ? 'part' : m === 'crec' ? 'crec' : V.rk.k;
    L.sort((a, b) => ((a[key] ?? -1e18) - (b[key] ?? -1e18)) * (m === 'total' ? V.rk.dir : -1));
    const th = (k, t, n) => `<th class="${n ? 'n' : ''}" data-vsort="${k}" style="cursor:pointer">${t}${V.rk.k === k && m === 'total' ? (V.rk.dir < 0 ? ' ▾' : ' ▴') : ''}</th>`;
    return `${compacto ? '' : `<div class="vseg" style="margin-bottom:8px">${[['total', 'Ventas totales'], ['prod', 'Productividad diaria'], ['part', 'Participación'], ['crec', 'Crecimiento']].map(([k, n]) => `<button class="${m === k ? 'on' : ''}" data-vrk="${k}">${n}</button>`).join('')}</div>`}
      <div class="scroll"><table class="vtable"><tr><th>#</th>${th('caja', 'Caja')}${compacto ? '' : th('emp', 'Empresa')}${th('n', 'Días', 1)}${th('venta', 'Venta', 1)}<th style="min-width:130px">Participación</th>${compacto ? '' : th('prom', 'Prom. día activo', 1) + th('max', 'Mayor día', 1) + th('min', 'Menor día', 1)}${th('crec', 'Var. vs comp.', 1)}</tr>
      ${L.map((o, i) => `<tr data-vcaja="${o.uid || ''}" style="cursor:pointer"><td>${i + 1}</td><td><b>${esc(o.caja)}</b>${compacto ? `<div class="muted" style="font-size:11px">${esc(empNom(o.emp))}</div>` : ''}</td>${compacto ? '' : `<td>${esc(empNom(o.emp))}</td>`}<td class="n">${o.n}</td><td class="n"><b>${COP(o.venta)}</b></td>
        <td><div class="vpbar"><div style="width:${o.part.toFixed(1)}%"></div></div><span style="font-size:12px">${o.part.toFixed(1).replace('.', ',')} %</span></td>
        ${compacto ? '' : `<td class="n">${COP(o.prom)}</td><td class="n">${COP(o.max)}</td><td class="n">${COP(o.min)}</td>`}<td class="n" style="color:${cpct(o.crec)};font-weight:700">${o.crec == null ? '<span class="muted">—</span>' : fpct(o.crec)}</td></tr>`).join('') || '<tr><td colspan="10" class="muted">Sin ventas registradas en el periodo.</td></tr>'}
      ${L.length ? `<tr style="font-weight:800"><td></td><td>Total</td>${compacto ? '' : '<td></td>'}<td class="n">${c.conD.length}</td><td class="n">${COP(c.tot)}</td><td>100 %</td>${compacto ? '' : '<td></td><td></td><td></td>'}<td></td></tr>` : ''}</table></div>`;
  }
  function mensual(c) {
    const y = c.h.slice(0, 4), m = {}; c.R.filter(r => r.fecha.slice(0, 4) === y && conVenta(r)).forEach(r => { const k = +r.fecha.slice(5, 7); m[k] = (m[k] || 0) + Number(r.venta); });
    const mx = Math.max(1, ...Object.values(m)), cur = +c.h.slice(5, 7);
    return `<div class="vmes">${MES.map((n, i) => { const v = m[i + 1]; return `<div title="${n}: ${v == null ? 'sin datos' : COP(v)}"><span class="vmv">${v == null ? '' : M(v)}</span><div class="vmb${i + 1 === cur ? ' cur' : ''}${v == null ? ' nd' : ''}" style="height:${v == null ? 3 : Math.max(4, v / mx * 150)}px"></div><span class="vax2">${n.slice(0, 3)}</span></div>`; }).join('')}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Los meses sin arqueos aparecen en gris: no significa que la venta haya sido $0.</p>`;
  }
  // Calendario de calor
  function calendario(c) {
    const mes = (c.h > hoy() ? hoy() : c.h).slice(0, 7) < c.d.slice(0, 7) ? c.d.slice(0, 7) : (c.h > hoy() ? hoy() : c.h).slice(0, 7);
    const ini = mes + '-01', fin = finMes(ini), S = serie(ini, fin, c.R), vals = S.filter(x => x.v != null).map(x => x.v);
    const mx = Math.max(1, ...vals), pr = mean(vals), md = c.meta ? c.meta / dias(c.d, c.h) : null;
    const nivel = v => { let r; if (V.calModo === 'prom') r = pr ? (v / pr - .5) : .5; else if (V.calModo === 'meta' && md) r = v / md - .3; else r = v / mx; return Math.max(.12, Math.min(1, r)); };
    const off = (pd(ini).getDay() + 6) % 7;
    return `<div class="vseg" style="margin-bottom:8px">${[['valor', 'Valor'], ['prom', 'vs. promedio'], ['meta', 'Cumplimiento meta']].map(([k, n]) => `<button class="${V.calModo === k ? 'on' : ''}" data-vcal="${k}" ${k === 'meta' && !md ? 'disabled title="Configura una meta"' : ''}>${n}</button>`).join('')}</div>
      <div class="vcalh"><b>${MES[+mes.slice(5) - 1]} ${mes.slice(0, 4)}</b></div>
      <div class="vcal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(off)}${S.map(x => { const fut = x.v === undefined, nd = x.v === null, z = x.v === 0;
        return `<button class="vcd${fut ? ' fut' : nd ? ' nd' : ''}" ${!fut && !nd ? `data-vdia="${x.f}" style="background:rgba(31,111,67,${nivel(x.v).toFixed(2)});color:${nivel(x.v) > .55 ? '#fff' : 'inherit'}"` : ''} title="${flarga(x.f)}: ${fut ? 'día futuro' : nd ? 'sin arqueos registrados' : COP(x.v)}"><b>${+x.f.slice(8)}</b><small>${fut ? '' : nd ? 'sin datos' : z ? '$0' : M(x.v)}</small></button>`; }).join('')}</div>
      <div class="vley" style="margin-top:6px"><span><i style="background:rgba(31,111,67,.9)"></i>Alta</span><span><i style="background:rgba(31,111,67,.5)"></i>Media</span><span><i style="background:rgba(31,111,67,.18)"></i>Baja</span><span><i style="background:#eceff1"></i>Sin datos</span><span><i style="background:#fff;border:1px dashed #cfd6d2"></i>Futuro</span></div>`;
  }
  // Día de la semana
  function semanaDia(c) {
    const g = [1, 2, 3, 4, 5, 6, 0].map(w => { const v = c.conD.filter(x => pd(x.f).getDay() === w).map(x => x.v); return { w, n: v.length, tot: sum(v), prom: mean(v) }; });
    const mx = Math.max(1, ...g.map(x => x.prom)), con = g.filter(x => x.n), fuerte = con.reduce((m, x) => !m || x.prom > m.prom ? x : m, null), debil = con.reduce((m, x) => !m || x.prom < m.prom ? x : m, null);
    return `<div class="vdow">${g.map(x => `<div title="${DIA[x.w]}: promedio ${COP(x.prom)} · ${x.n} registros"><span class="vmv">${x.n ? M(x.prom) : ''}</span><div class="vmb${fuerte && x.w === fuerte.w ? ' cur' : ''}${!x.n ? ' nd' : ''}" style="height:${x.n ? Math.max(4, x.prom / mx * 140) : 3}px"></div><span class="vax2">${DIA3[x.w]}</span></div>`).join('')}</div>
      <table class="vtable" style="margin-top:8px"><tr><th>Día</th><th class="n">Registros</th><th class="n">Promedio</th><th class="n">Acumulado</th><th class="n">Part.</th></tr>${g.map(x => `<tr><td>${DIA[x.w]}</td><td class="n">${x.n}</td><td class="n">${x.n ? COP(x.prom) : '—'}</td><td class="n">${COP(x.tot)}</td><td class="n">${c.tot ? (x.tot / c.tot * 100).toFixed(1).replace('.', ',') + ' %' : '—'}</td></tr>`).join('')}</table>
      ${fuerte ? `<p style="font-size:13px;margin:6px 0 0">💪 Más fuerte: <b>${DIA[fuerte.w]}</b> (${COP(fuerte.prom)} promedio) · 🔻 Más débil: <b>${DIA[debil.w]}</b> (${COP(debil.prom)})</p>` : ''}
      <p class="muted" style="font-size:12px;margin:4px 0 0">Promedios calculados solo con fechas que tienen arqueos registrados.</p>`;
  }
  function semanasMes(c) {
    const W = {}; c.conD.forEach(x => { const dw = (pd(x.f).getDay() + 6) % 7, lun = add(x.f, -dw); (W[lun] = W[lun] || []).push(x.v); });
    const ks = Object.keys(W).sort(), mx = Math.max(1, ...ks.map(k => sum(W[k])));
    return ks.length ? `<table class="vtable"><tr><th>Semana</th><th class="n">Días</th><th class="n">Venta</th><th class="n">Prom./día</th><th class="n">Var.</th><th style="min-width:120px"></th></tr>${ks.map((k, i) => { const t = sum(W[k]), p = i ? pct(mean(W[k]), mean(W[ks[i - 1]])) : null; return `<tr><td>${fcorta(k)} – ${fcorta(add(k, 6))}</td><td class="n">${W[k].length}</td><td class="n"><b>${COP(t)}</b></td><td class="n">${COP(mean(W[k]))}</td><td class="n" style="color:${cpct(p)};font-weight:700">${p == null ? '—' : fpct(p)}</td><td><div class="vpbar"><div style="width:${t / mx * 100}%"></div></div></td></tr>`; }).join('')}</table><p class="muted" style="font-size:12px;margin:4px 0 0">La variación compara el promedio por día activo de cada semana con el de la anterior (las semanas incompletas no se distorsionan).</p>` : '<p class="muted">Sin datos.</p>';
  }
  function metodosPago(c) {
    const A = c.R.filter(r => r.fecha >= c.d && r.fecha <= c.h && conVenta(r)), conP = A.filter(r => r.pos && Object.keys(r.pos).length);
    if (!conP.length) return '<p class="muted">Sin datos disponibles: el detalle por medio de pago solo existe en los arqueos donde se registró la venta según el POS.</p>';
    const m = {}; let tv = 0; conP.forEach(r => { const v = Number(r.venta); tv += v; let otros = 0; Object.entries(r.pos).forEach(([k, x]) => { m[k] = (m[k] || 0) + Number(x || 0); otros += Number(x || 0); }); m.Efectivo = (m.Efectivo || 0) + Math.max(0, v - otros); });
    const L = Object.entries(m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), cols = ['#1f6f43', '#4caf7a', '#f2c94c', '#6c9bd2', '#8e7cc3', '#b0b8b4', '#e07b39'];
    let a0 = 0; const arcs = L.map(([k, v], i) => { const a1 = a0 + v / tv * Math.PI * 2, lg = a1 - a0 > Math.PI ? 1 : 0, p = (a) => [70 + 60 * Math.sin(a), 70 - 60 * Math.cos(a)], s = p(a0), e = p(a1 - 1e-6); a0 = a1; return `<path d="M${s[0]} ${s[1]} A60 60 0 ${lg} 1 ${e[0]} ${e[1]}" stroke="${cols[i % 7]}" stroke-width="22" fill="none"/>`; }).join('');
    return `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 140 140" width="140" height="140">${arcs}<text x="70" y="68" text-anchor="middle" style="font-weight:800;font-size:14px">${M(tv)}</text><text x="70" y="84" text-anchor="middle" class="vax">con detalle</text></svg>
      <div style="flex:1;min-width:160px">${L.map(([k, v], i) => `<div class="linea" style="font-size:13px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${cols[i % 7]};margin-right:6px"></i>${esc(k)}</span><b>${(v / tv * 100).toFixed(1).replace('.', ',')} %</b></div>`).join('')}</div></div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Basado en ${conP.length} de ${A.length} arqueos (${c.tot ? (tv / c.tot * 100).toFixed(0) : 0} % de la venta) que tienen el detalle del POS. Efectivo = venta − otros medios.</p>`;
  }
  // Hallazgos automáticos (reglas)
  function hallazgos(c) {
    const H = { pos: [], opo: [], ale: [], cal: [] }, rk = porCaja(c).sort((a, b) => b.venta - a.venta), vp = c.hayC ? pct(c.tot, c.totC) : null;
    if (vp != null) (vp >= 0 ? H.pos : H.ale).push(`Las ventas ${vp >= 0 ? 'crecieron' : 'disminuyeron'} ${Math.abs(vp).toFixed(1).replace('.', ',')} % frente al periodo de comparación (${vp >= 0 ? '+' : ''}${COP(c.tot - c.totC)}).`);
    if (rk[0] && rk.length > 1 && rk[0].part >= 35) H.opo.push(`La caja ${esc(rk[0].caja)} (${esc(empNom(rk[0].emp))}) concentra el ${rk[0].part.toFixed(1).replace('.', ',')} % de las ventas del periodo.`);
    if (rk.length >= 3 && sum(rk.slice(0, 2).map(x => x.part)) >= 70) H.opo.push(`Alta concentración: dos cajas suman el ${sum(rk.slice(0, 2).map(x => x.part)).toFixed(0)} % de la venta.`);
    if (c.mejor && c.prom && c.conD.length >= 5 && c.mejor.v >= 2 * c.prom) H.pos.push(`El mejor día (${fcorta(c.mejor.f)}) vendió ${(c.mejor.v / c.prom).toFixed(1).replace('.', ',')} veces el promedio diario.`);
    const allD = serie('2000-01-01' < c.d ? add(c.d, -365) : c.d, c.d > hoy() ? c.d : add(c.d, -1), c.R).filter(x => x.v != null);
    if (c.mejor && allD.length >= 20 && c.mejor.v > Math.max(...allD.map(x => x.v))) H.pos.push(`¡Nuevo récord! El ${fcorta(c.mejor.f)} es el día de mayor venta registrado (${COP(c.mejor.v)}).`);
    const dw = [0, 1, 2, 3, 4, 5, 6].map(w => ({ w, v: c.conD.filter(x => pd(x.f).getDay() === w).map(x => x.v) })).filter(x => x.v.length >= 2);
    if (dw.length >= 4) { const f = dw.reduce((m, x) => mean(x.v) > mean(m.v) ? x : m); H.pos.push(`Los ${DIA[f.w].toLowerCase()}s presentan el mayor promedio de ventas (${COP(mean(f.v))}).`); }
    const W = {}; c.conD.forEach(x => { const k = add(x.f, -((pd(x.f).getDay() + 6) % 7)); (W[k] = W[k] || []).push(x.v); }); const ks = Object.keys(W).sort();
    if (ks.length >= 2 && W[ks[ks.length - 1]].length >= 3) { const p = pct(mean(W[ks[ks.length - 1]]), mean(W[ks[ks.length - 2]])); if (Math.abs(p) >= 5) (p >= 0 ? H.pos : H.ale).push(`El promedio diario de la última semana ${p >= 0 ? 'subió' : 'bajó'} ${Math.abs(p).toFixed(1).replace('.', ',')} % frente a la semana anterior.`); }
    if (c.meta && c.proy.futuros) { if (c.proy.prob < c.meta) H.ale.push(`Al ritmo actual la proyección probable (${COP(c.proy.prob)}) no alcanza la meta (${COP(c.meta)}): se requieren ${COP((c.meta - c.tot) / c.proy.futuros)} diarios en los ${c.proy.futuros} días que faltan.`); else H.pos.push(`La proyección probable (${COP(c.proy.prob)}) supera la meta del periodo.`); }
    rk.forEach(o => { if (o.crec != null && Math.abs(o.crec) >= 40 && o.prev > 0.05 * c.totC) H.ale.push(`La caja ${esc(o.caja)} cambió ${fpct(o.crec)} frente al periodo de comparación: comportamiento muy diferente al habitual.`); });
    const q = calidad(c);
    if (q.sinReg.length) H.cal.push(`${q.sinReg.length} combinación${q.sinReg.length > 1 ? 'es' : ''} empresa/día del periodo sin arqueos registrados.`);
    if (q.inc.length) H.cal.push(`${q.inc.length} arqueo${q.inc.length > 1 ? 's' : ''} con venta o conteo sin registrar.`);
    if (q.atip.length) H.cal.push(`${q.atip.length} día${q.atip.length > 1 ? 's' : ''} con venta atípica (muy lejos del promedio de su caja): revisa que el valor esté bien digitado.`);
    if (q.dup.length) H.cal.push(`${q.dup.length} caja${q.dup.length > 1 ? 's' : ''} con más de un arqueo el mismo día.`);
    return H;
  }
  function calidad(c) {
    const A = c.R.filter(r => r.fecha >= c.d && r.fecha <= c.h), hastaP = c.h > hoy() ? add(hoy(), -1) : c.h, emps = V.emp ? [V.emp] : E.empresas.map(e => e.id);
    const sinReg = []; emps.forEach(e => { for (let x = c.d; x <= hastaP; x = add(x, 1)) if (!A.some(r => r.empresa_id === e && r.fecha === x && (V.caja ? r.usuario_id === V.caja : 1))) sinReg.push({ e, f: x }); });
    const g = {}; A.forEach(r => { const k = r.empresa_id + '|' + r.usuario_id + '|' + r.fecha; (g[k] = g[k] || []).push(r); });
    const dup = Object.values(g).filter(x => x.length > 1);
    const inc = A.filter(r => !r.sin_venta && (!r.venta_reg || !r.conteo_reg));
    const porC = {}; A.filter(conVenta).forEach(r => (porC[r.usuario_id || r.empresa_id] = porC[r.usuario_id || r.empresa_id] || []).push(r));
    const atip = []; Object.values(porC).forEach(L => { if (L.length < 8) return; const v = L.map(r => Number(r.venta)), m = mean(v), s = sd(v), med = quant(v, .5); L.forEach(r => { const x = Number(r.venta); if ((s && Math.abs(x - m) / s > 3) || x > med * 5 || x < med / 8) atip.push(r); }); });
    const activas = E.usuarios_pos.filter(u => u.activo !== false && emps.includes(u.empresa_id) && (!V.caja || u.id === V.caja)), sinInfo = activas.filter(u => !A.some(r => r.usuario_id === u.id));
    const ult = A.reduce((m, r) => r.act && r.act > m ? r.act : m, '');
    return { sinReg, dup, inc, atip, sinInfo, ult };
  }
  function bloqueCalidad(c) {
    const q = calidad(c), it = (t, L, f) => `<details class="vq"><summary><b>${L.length}</b> ${t}</summary>${L.length ? `<div class="vql">${L.slice(0, 60).map(f).join('')}${L.length > 60 ? `<div class="muted">… y ${L.length - 60} más</div>` : ''}</div>` : '<div class="muted" style="padding:6px">Nada que revisar.</div>'}</details>`;
    const lnk = r => `<button class="link" data-varq="${r.fecha}|${r.usuario_id || ''}">${fcorta(r.fecha)} · ${esc(r.caja)} · ${esc(empNom(r.empresa_id))}</button>`;
    return `${it('fechas sin arqueos registrados (empresa/día)', q.sinReg, x => `<div>${fcorta(x.f)} · ${esc(empNom(x.e))} <button class="link" data-varq="${x.f}|">ver arqueos</button></div>`)}
      ${it('cajas activas sin información en el periodo', q.sinInfo, u => `<div>${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</div>`)}
      ${it('cajas con más de un arqueo el mismo día', q.dup, L => `<div>${lnk(L[0])} · ${L.length} arqueos (${L.map(r => COP(r.venta)).join(' + ')})</div>`)}
      ${it('arqueos incompletos (venta o conteo sin registrar)', q.inc, r => `<div>${lnk(r)} · ${!r.venta_reg ? 'venta sin registrar' : 'conteo sin registrar'}</div>`)}
      ${it('valores atípicos de venta', q.atip, r => `<div>${lnk(r)} · ${COP(r.venta)}</div>`)}
      <p class="muted" style="font-size:12px;margin:8px 0 0">Última actualización de un arqueo del periodo: ${q.ult ? new Date(q.ult).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'}. Nada se modifica automáticamente: toca un registro para revisarlo en Arqueos.</p>`;
  }
  function bloqueHallazgos(c) {
    const H = hallazgos(c), sec = (t, ic, L, col) => L.length ? `<div class="vh" style="border-left-color:${col}"><b>${ic} ${t}</b>${L.map(x => `<div>• ${x}</div>`).join('')}</div>` : '';
    const html = sec('Resultados positivos', '✅', H.pos, 'var(--verde)') + sec('Oportunidades de mejora', '💡', H.opo, '#f2c94c') + sec('Alertas comerciales', '⚠️', H.ale, 'var(--rojo)') + sec('Calidad de la información', '🧹', H.cal, '#b54708');
    return html || '<p class="muted">No hay hallazgos relevantes con los datos del periodo.</p>';
  }
  function bloqueProy(c) {
    const p = c.proy, enCurso = p.futuros > 0;
    if (!enCurso) return `<p>El periodo ya terminó: la venta final fue <b>${COP(c.tot)}</b>.</p>`;
    if (!p.base) return '<p class="muted">Sin datos disponibles para proyectar.</p>';
    const prev = c.hayC && !V.cmpEquiv ? c.totC : null, row = (t, v, n) => `<div class="vproy"><div><b>${t}</b> ${info(n)}</div><div class="vkv" style="font-size:20px">${COP(v)}</div><div class="muted" style="font-size:12px">Restante estimado: ${COP(v - c.tot)}${c.meta ? ' · ' + (v >= c.meta ? '✅ alcanza la meta' : '❌ no alcanza la meta') : ''}</div></div>`;
    return `<div class="vgrid3">${row('Conservador', p.cons, 'Venta actual + días que faltan × percentil 25 de la venta diaria (un día flojo típico).')}${row('Probable', p.prob, p.okDow ? 'Venta actual + para cada día que falta, el promedio histórico (8 semanas) de ese día de la semana.' : 'Venta actual + días que faltan × promedio diario (aún no hay 2 registros de cada día de la semana para ajustar).')}${row('Optimista', p.opt, 'Venta actual + días que faltan × percentil 75 de la venta diaria (un día bueno típico).')}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Venta acumulada: ${COP(c.tot)} · ${p.futuros} día${p.futuros > 1 ? 's' : ''} por transcurrir${c.sinReg.length ? ` · ⚠️ ${c.sinReg.length} día${c.sinReg.length > 1 ? 's' : ''} pasado${c.sinReg.length > 1 ? 's' : ''} sin arqueos (posibles registros pendientes; no se proyectan)` : ''}${prev ? ` · Frente al periodo anterior completo: ${fpct(pct(p.prob, prev))}` : ''}. Son estimaciones, no resultados garantizados.</p>
      ${c.meta && p.base >= 7 ? `<p style="font-size:13px;margin:6px 0 0">Probabilidad cualitativa de alcanzar la meta: <b>${p.opt < c.meta ? 'baja' : p.prob >= c.meta ? (p.cons >= c.meta ? 'alta' : 'media-alta') : 'media'}</b> (según en qué escenario se alcanza).</p>` : ''}`;
  }
  function bloqueMeta(c) {
    if (!c.meta) return `<p class="muted">No hay meta configurada para este periodo.</p><button class="btn peq" data-vact="metas">Configurar metas</button>`;
    const pc = c.tot / c.meta * 100, trans = c.S.filter(x => x.v !== undefined).length, esp = trans / c.S.length * 100, falt = Math.max(0, c.meta - c.tot);
    return `<div class="vmeta-b"><div style="display:flex;justify-content:space-between"><b>${COP(c.tot)}</b><span class="muted">Meta ${COP(c.meta)}</span></div>
      <div class="vprog"><div style="width:${Math.min(100, pc)}%;background:${pc >= esp ? 'var(--verde)' : pc >= esp * .85 ? '#f2a43a' : 'var(--rojo)'}"></div><i style="left:${Math.min(100, esp)}%" title="Ritmo esperado"></i></div>
      <div class="vgrid3" style="margin-top:8px"><div><span class="muted">Cumplimiento</span><br><b>${pc.toFixed(1).replace('.', ',')} %</b></div><div><span class="muted">Faltante</span><br><b>${COP(falt)}</b></div><div><span class="muted">Días restantes</span><br><b>${c.fut}</b></div>
      <div><span class="muted">Promedio requerido</span><br><b>${c.fut ? COP(falt / c.fut) : '—'}</b></div><div><span class="muted">Proyección probable</span><br><b>${COP(c.proy.prob)}</b></div><div><span class="muted">Estado</span><br><b style="color:${pc >= esp ? 'var(--verde)' : 'var(--rojo)'}">${pc >= esp ? 'Al ritmo o adelantado' : 'Por debajo del ritmo'}</b></div></div></div>`;
  }

  // ---------- pestañas ----------
  function tabResumen(c) {
    return `${kpis(c)}
      <div class="vrow"><div class="card v2"><div class="top"><h2>Evolución diaria de ventas</h2>${selModo()}</div>${grafico(c)}</div><div class="card v1"><h2>Cumplimiento de meta</h2>${bloqueMeta(c)}<h3 style="margin-top:14px">Medios de pago (POS)</h3>${metodosPago(c)}</div></div>
      <div class="vrow"><div class="card v2"><h2>Ranking de cajas</h2>${ranking(c, true)}</div><div class="card v1"><h2>Comparativo mensual · ${c.h.slice(0, 4)}</h2>${mensual(c)}</div></div>
      <div class="vrow"><div class="card v1"><h2>Calendario comercial</h2>${calendario(c)}</div><div class="card v1"><h2>Por día de la semana</h2>${semanaDia(c)}</div></div>
      <div class="vrow"><div class="card v1"><h2>Proyección de cierre</h2>${bloqueProy(c)}</div><div class="card v1"><h2>💡 Hallazgos del periodo</h2>${bloqueHallazgos(c)}</div></div>
      <div class="card"><h2>🧹 Calidad de la información</h2>${bloqueCalidad(c)}</div>`;
  }
  function tabDia(c) {
    return `${kpis(c)}<div class="card"><div class="top"><h2>Ventas por día</h2>${selModo()}</div>${grafico(c, 340)}</div>
      <div class="vrow"><div class="card v1"><h2>Calendario comercial</h2>${calendario(c)}</div><div class="card v1"><h2>Detalle diario</h2><div class="scroll" style="max-height:460px"><table class="vtable"><tr><th>Fecha</th><th class="n">Venta</th><th class="n">vs. prom.</th><th class="n">Cajas</th></tr>
      ${c.S.filter(x => x.v !== undefined).reverse().map(x => `<tr ${x.v != null ? `data-vdia="${x.f}" style="cursor:pointer"` : ''}><td>${DIA3[pd(x.f).getDay()]} ${ddmm(x.f)}</td><td class="n">${x.v == null ? '<span class="muted">sin datos</span>' : '<b>' + COP(x.v) + '</b>'}</td><td class="n" style="color:${cpct(x.v == null ? null : pct(x.v, c.prom))}">${x.v == null ? '' : fpct(pct(x.v, c.prom))}</td><td class="n">${c.R.filter(r => r.fecha === x.f && conVenta(r)).length || ''}</td></tr>`).join('')}</table></div></div></div>`;
  }
  const tabCaja = c => `${kpis(c)}<div class="card"><h2>Ranking comercial de cajas</h2>${ranking(c)}<p class="muted" style="font-size:12px;margin:6px 0 0">Toca una caja para ver su evolución. Las ventas no se atribuyen a empleados: una caja puede tener relevos y usuarios compartidos.</p></div>`;
  const tabSemana = c => `<div class="vrow"><div class="card v1"><h2>Por día de la semana</h2>${semanaDia(c)}</div><div class="card v1"><h2>Por semanas</h2>${semanasMes(c)}</div></div>`;
  function tabComp(c) {
    const emps = E.empresas, cajas = E.usuarios_pos.filter(u => !V.emp || u.empresa_id === V.emp);
    const tE = emps.map(e => { const a = sum(c.R.filter(r => r.empresa_id === e.id && r.fecha >= c.d && r.fecha <= c.h && conVenta(r)).map(r => +r.venta)), b = sum(c.R.filter(r => r.empresa_id === e.id && r.fecha >= c.cd && r.fecha <= c.ch && conVenta(r)).map(r => +r.venta)); return { e, a, b }; });
    const vc = id => ({ a: sum(c.R.filter(r => r.usuario_id === id && r.fecha >= c.d && r.fecha <= c.h && conVenta(r)).map(r => +r.venta)), d: new Set(c.R.filter(r => r.usuario_id === id && r.fecha >= c.d && r.fecha <= c.h && conVenta(r)).map(r => r.fecha)).size });
    const A = V.cajaA && vc(V.cajaA), B = V.cajaB && vc(V.cajaB);
    return `<div class="card"><div class="top"><h2>Periodo vs. comparación</h2>${selModo()}</div><p class="muted" style="margin:0 0 6px">${ddmm(c.d)} – ${ddmm(c.h)} frente a ${ddmm(c.cd)} – ${ddmm(c.ch)} (${V.cmpEquiv ? 'días equivalentes' : 'periodos completos'}; cámbialo arriba). La línea punteada es el periodo de comparación, alineado día a día.</p>${grafico(c)}
      <div class="vk" style="margin-top:10px">${kpi('Periodo actual', COP(c.tot), c.conD.length + ' días con registro', 'Suma de ventas del periodo filtrado.')}${kpi('Comparación', c.hayC ? COP(c.totC) : 'Sin datos disponibles', c.C.filter(x => x.v != null).length + ' días con registro', 'Suma de ventas del periodo de comparación.')}${kpi('Diferencia', c.hayC ? COP(c.tot - c.totC) : '—', c.hayC ? `<b style="color:${cpct(pct(c.tot, c.totC))}">${fpct(pct(c.tot, c.totC))}</b>` : '', 'Periodo actual − comparación.')}</div>
      ${c.hayC && c.conD.length !== c.C.filter(x => x.v != null).length ? `<p style="font-size:13px;color:#b54708;margin:6px 0 0">⚠️ Cobertura distinta: ${c.conD.length} días con registro vs. ${c.C.filter(x => x.v != null).length}. Compara también el promedio diario.</p>` : ''}</div>
      <div class="vrow"><div class="card v1"><h2>${esc(emps.map(e => e.nombre).join(' vs. '))}</h2><table class="vtable"><tr><th>Empresa</th><th class="n">Periodo</th><th class="n">Comparación</th><th class="n">Var.</th><th class="n">Part.</th></tr>${tE.map(x => { const tt = sum(tE.map(z => z.a)); return `<tr><td><b>${esc(x.e.nombre)}</b></td><td class="n">${COP(x.a)}</td><td class="n">${x.b ? COP(x.b) : '—'}</td><td class="n" style="color:${cpct(x.b ? pct(x.a, x.b) : null)}">${x.b ? fpct(pct(x.a, x.b)) : '—'}</td><td class="n">${tt ? (x.a / tt * 100).toFixed(1).replace('.', ',') + ' %' : '—'}</td></tr>`; }).join('')}</table></div>
      <div class="card v1"><h2>Una caja frente a otra</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="vCA" style="width:auto"><option value="">Caja A…</option>${cajas.map(u => `<option value="${u.id}" ${V.cajaA === u.id ? 'selected' : ''}>${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</option>`).join('')}</select><select id="vCB" style="width:auto"><option value="">Caja B…</option>${cajas.map(u => `<option value="${u.id}" ${V.cajaB === u.id ? 'selected' : ''}>${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</option>`).join('')}</select></div>
      ${A && B ? `<table class="vtable" style="margin-top:8px"><tr><th></th><th class="n">A</th><th class="n">B</th><th class="n">Diferencia</th></tr><tr><td>Venta</td><td class="n">${COP(A.a)}</td><td class="n">${COP(B.a)}</td><td class="n">${COP(A.a - B.a)}</td></tr><tr><td>Días con venta</td><td class="n">${A.d}</td><td class="n">${B.d}</td><td class="n">${A.d - B.d}</td></tr><tr><td>Prom. día activo</td><td class="n">${COP(A.d ? A.a / A.d : 0)}</td><td class="n">${COP(B.d ? B.a / B.d : 0)}</td><td class="n">${COP((A.d ? A.a / A.d : 0) - (B.d ? B.a / B.d : 0))}</td></tr></table>` : '<p class="muted" style="margin-top:8px">Elige dos cajas.</p>'}</div></div>`;
  }
  function tabMetas(c) {
    const tipos = [['diaria', 'Diaria'], ['semanal', 'Semanal'], ['mensual', 'Mensual'], ['anual', 'Anual']];
    return `<div class="vrow"><div class="card v1"><h2>Cumplimiento del periodo</h2>${bloqueMeta(c)}</div><div class="card v1"><h2>Proyección de cierre</h2>${bloqueProy(c)}</div></div>
      <div class="card"><div class="top"><h2>Metas configuradas</h2><button class="btn peq" data-vact="metas">✏️ Editar metas</button></div>
      <table class="vtable"><tr><th>Empresa / caja</th>${tipos.map(([, n]) => `<th class="n">${n}</th>`).join('')}</tr>
      ${E.empresas.map(e => `<tr><td><b>${esc(e.nombre)}</b></td>${tipos.map(([k]) => `<td class="n">${metaDe(k, e.id) ? COP(metaDe(k, e.id)) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')}
      ${V.metas.filter(m => m.usuario_id && Number(m.valor) > 0).map(m => { const u = E.usuarios_pos.find(x => x.id === m.usuario_id); return `<tr><td>Caja ${esc(u ? u.nombre : '')} · ${esc(empNom(m.empresa_id))}</td>${tipos.map(([k]) => `<td class="n">${k === m.tipo ? COP(m.valor) : ''}</td>`).join('')}</tr>`; }).join('')}</table></div>`;
  }
  const tabIntel = c => `<div class="vrow"><div class="card v1"><h2>💡 Hallazgos del periodo</h2>${bloqueHallazgos(c)}</div><div class="card v1"><h2>🧹 Calidad de la información</h2>${bloqueCalidad(c)}</div></div>
    <div class="card"><h2>Indicadores no disponibles</h2><p class="muted" style="margin:0">Con los datos actuales (venta total por arqueo) no se pueden calcular de forma confiable: número de transacciones, ticket promedio, ventas por producto o categoría, productos más vendidos, ventas por hora, costo de mercancía, margen bruto, rentabilidad ni rotación de inventario. Se habilitarán cuando el aplicativo se conecte con la base de datos del POS. Los medios de pago solo se muestran para los arqueos que tienen el detalle del POS.</p></div>`;

  // ---------- detalle de un día ----------
  function detalleDia(f, c) {
    const A = c.R.filter(r => r.fecha === f), conV = A.filter(conVenta), tot = sum(conV.map(r => +r.venta));
    const sem = add(f, -7), vs = sum(c.R.filter(r => r.fecha === sem && conVenta(r)).map(r => +r.venta)), haySem = c.R.some(r => r.fecha === sem && conVenta(r));
    abrirModal(`<div class="top"><h2 style="margin:0">${flarga(f)}</h2><button class="btn peq sec" onclick="cerrarModal()">Cerrar</button></div>
      <div class="vk" style="margin-top:10px">${kpi('Venta del día', COP(tot), '', 'Suma de la venta registrada en los arqueos de ese día.')}${kpi('vs. promedio', c.prom ? fpct(pct(tot, c.prom)) : '—', 'Promedio: ' + COP(c.prom), 'Venta del día frente al promedio diario del periodo.')}${kpi('vs. ' + DIA[pd(f).getDay()].toLowerCase() + ' anterior', haySem ? fpct(pct(tot, vs)) : 'Sin datos', haySem ? COP(vs) + ' el ' + fcorta(sem) : '', 'Comparación con el mismo día de la semana anterior.')}</div>
      <table class="vtable" style="margin-top:10px"><tr><th>Caja</th><th>Empresa</th><th class="n">Venta</th><th class="n">Part.</th><th class="n">Descuadre</th><th></th></tr>
      ${A.sort((a, b) => b.venta - a.venta).map(r => `<tr><td><b>${esc(r.caja)}</b></td><td>${esc(empNom(r.empresa_id))}</td><td class="n">${r.sin_venta ? '<span class="muted">sin venta</span>' : COP(r.venta)}</td><td class="n">${tot && conVenta(r) ? (r.venta / tot * 100).toFixed(1).replace('.', ',') + ' %' : ''}</td><td class="n" style="color:${Number(r.dif) < 0 ? 'var(--rojo)' : 'inherit'}">${r.cuadrado ? 'cuadrado' : !r.conteo_reg ? 'sin conteo' : Number(r.dif) ? COP(r.dif) : '✓'}</td><td><button class="link" data-varq="${f}|${r.usuario_id || ''}">ver arqueo</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Sin arqueos ese día.</td></tr>'}</table>
      <p class="muted" style="font-size:12px">${conV.length} caja${conV.length === 1 ? '' : 's'} con venta registrada.</p>`, true);
    $('modal').querySelectorAll('[data-varq]').forEach(b => b.onclick = () => irArq(b.dataset.varq));
  }
  function detalleCaja(uid, c) {
    const u = E.usuarios_pos.find(x => x.id === uid); if (!u) return;
    const R = V.rows.filter(r => r.usuario_id === uid && conVenta(r)), porD = {}; R.forEach(r => porD[r.fecha] = (porD[r.fecha] || 0) + +r.venta);
    const S = serie(c.d, c.h, R), mx = Math.max(1, ...S.filter(x => x.v != null).map(x => x.v)), porM = {}; R.forEach(r => porM[r.fecha.slice(0, 7)] = (porM[r.fecha.slice(0, 7)] || 0) + +r.venta);
    const W = {}; S.filter(x => x.v != null).forEach(x => { const k = add(x.f, -((pd(x.f).getDay() + 6) % 7)); W[k] = (W[k] || 0) + x.v; });
    abrirModal(`<div class="top"><h2 style="margin:0">Caja ${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</h2><span><button class="btn peq" id="vFiltCaja">Filtrar el tablero por esta caja</button> <button class="btn peq sec" onclick="cerrarModal()">Cerrar</button></span></div>
      <h3>Evolución diaria (${ddmm(c.d)} – ${ddmm(c.h)})</h3><div style="display:flex;align-items:flex-end;gap:2px;height:150px">${S.map(x => `<div title="${fcorta(x.f)}: ${x.v == null ? 'sin datos' : COP(x.v)}" style="flex:1;background:${x.v == null ? '#eceff1' : '#4caf7a'};height:${x.v == null ? 2 : Math.max(3, x.v / mx * 140)}px;border-radius:2px 2px 0 0"></div>`).join('')}</div>
      <div class="vrow"><div class="v1"><h3>Por semana</h3><table class="vtable">${Object.keys(W).sort().map(k => `<tr><td>${fcorta(k)} – ${fcorta(add(k, 6))}</td><td class="n">${COP(W[k])}</td></tr>`).join('') || '<tr><td class="muted">Sin datos</td></tr>'}</table></div>
      <div class="v1"><h3>Por mes</h3><table class="vtable">${Object.keys(porM).sort().map(k => `<tr><td>${MES[+k.slice(5) - 1]} ${k.slice(0, 4)}</td><td class="n">${COP(porM[k])}</td></tr>`).join('') || '<tr><td class="muted">Sin datos</td></tr>'}</table></div></div>`, true);
    $('vFiltCaja').onclick = () => { V.emp = u.empresa_id; V.caja = uid; guardar(); cerrarModal(); pintar(); };
  }
  function irArq(k) {
    const [f, u] = k.split('|'); cerrarModal();
    try { FQ.rango = 'otro'; FQ.desde = f; FQ.hasta = f; guardarF('arq2', FQ); arqF.caja = u ? (E.usuarios_pos.find(x => x.id === u) || {}).nombre || '' : ''; } catch (e) { }
    irTab('arq');
  }

  // ---------- interacción ----------
  function enlazarContenido(c) {
    const C = $('vCont');
    C.querySelectorAll('[data-vmodo]').forEach(b => b.onclick = () => { V.modoGraf = b.dataset.vmodo; guardar(); pintar(); });
    C.querySelectorAll('[data-vcal]').forEach(b => b.onclick = () => { V.calModo = b.dataset.vcal; guardar(); pintar(); });
    C.querySelectorAll('[data-vrk]').forEach(b => b.onclick = () => { V.rk.modo = b.dataset.vrk; pintar(); });
    C.querySelectorAll('[data-vsort]').forEach(b => b.onclick = () => { const k = b.dataset.vsort; V.rk.modo = 'total'; V.rk.dir = V.rk.k === k ? -V.rk.dir : -1; V.rk.k = k; pintar(); });
    C.querySelectorAll('[data-vcaja]').forEach(t => t.onclick = () => t.dataset.vcaja && detalleCaja(t.dataset.vcaja, c));
    C.querySelectorAll('[data-vdia]').forEach(t => t.onclick = () => { const f = t.dataset.vdia; if (c.R.some(r => r.fecha === f)) detalleDia(f, c); });
    C.querySelectorAll('[data-varq]').forEach(b => b.onclick = () => irArq(b.dataset.varq));
    C.querySelectorAll('[data-vact]').forEach(b => b.onclick = () => { const a = b.dataset.vact; if (a === 'metas') editarMetas(); else if (a.startsWith('dia:')) detalleDia(a.slice(4), c); });
    C.querySelectorAll('[data-vinfo]').forEach(b => b.onclick = e => { e.stopPropagation(); toast(b.dataset.vinfo); });
    if ($('vCA')) $('vCA').onchange = () => { V.cajaA = $('vCA').value; pintar(); };
    if ($('vCB')) $('vCB').onchange = () => { V.cajaB = $('vCB').value; pintar(); };
    const svg = C.querySelector('[data-vgraf]'), tip = $('vTip');
    if (svg && tip) svg.querySelectorAll('[data-vi]').forEach(r => { r.onmousemove = ev => { const i = +r.dataset.vi, x = c.S[i]; if (!x) return; const cx = c.C[i];
      tip.innerHTML = `<b>${DIA3[pd(x.f).getDay()]} ${ddmm(x.f)}</b><br>${x.v === undefined ? 'Día futuro' : x.v == null ? 'Sin arqueos registrados' : COP(x.v) + (c.prom ? `<br><span style="color:${cpct(pct(x.v, c.prom))}">${fpct(pct(x.v, c.prom))} vs. promedio</span>` : '')}${cx && cx.v != null ? `<br><span class="muted">Comparación (${fcorta(cx.f)}): ${COP(cx.v)}</span>` : ''}`;
      const box = svg.parentElement.getBoundingClientRect(); tip.style.left = Math.min(box.width - 190, ev.clientX - box.left + svg.parentElement.scrollLeft + 12) + 'px'; tip.style.top = (ev.clientY - box.top + 10) + 'px'; tip.classList.remove('hidden'); };
      r.onmouseleave = () => tip.classList.add('hidden'); });
  }
  function editarMetas() {
    const tipos = [['diaria', 'Diaria'], ['semanal', 'Semanal'], ['mensual', 'Mensual'], ['anual', 'Anual']], fm = v => v ? COP(v).replace('$ ', '') : '';
    abrirModal(`<h2>Metas comerciales</h2><p class="muted">Por empresa. Déjalas vacías si no aplican. Opcionalmente, metas mensuales por caja.</p>
      <table class="vtable"><tr><th></th>${tipos.map(([, n]) => `<th>${n}</th>`).join('')}</tr>${E.empresas.map(e => `<tr><td><b>${esc(e.nombre)}</b></td>${tipos.map(([k]) => `<td><input data-vm="${e.id}||${k}" inputmode="numeric" value="${fm(metaDe(k, e.id))}" placeholder="$ 0" style="min-width:110px"></td>`).join('')}</tr>`).join('')}</table>
      <details style="margin-top:10px"><summary><b>Metas mensuales por caja (opcional)</b></summary><table class="vtable">${E.usuarios_pos.filter(u => u.activo !== false).map(u => `<tr><td>${esc(u.nombre)} · ${esc(empNom(u.empresa_id))}</td><td><input data-vm="${u.empresa_id}|${u.id}|mensual" inputmode="numeric" value="${fm(metaDe('mensual', null, u.id))}" placeholder="$ 0"></td></tr>`).join('')}</table></details>
      <p class="error" id="vmErr"></p><div class="fila"><button class="btn sec" onclick="cerrarModal()">Cancelar</button><button class="btn" id="vmOk">Guardar metas</button></div>`, true);
    $('modal').querySelectorAll('[data-vm]').forEach(i => i.oninput = () => { const v = i.value.replace(/\D/g, '').slice(0, 13); i.value = v ? Number(v).toLocaleString('es-CO') : ''; });
    $('vmOk').onclick = async () => {
      $('vmOk').disabled = true;
      try {
        for (const i of $('modal').querySelectorAll('[data-vm]')) {
          const [e, u, t] = i.dataset.vm.split('|'), v = Number(i.value.replace(/\D/g, '')) || 0, prev = u ? metaDe('mensual', null, u) : metaDe(t, e);
          if ((prev || 0) !== v) await rpc('ventas_meta_guardar', { p_empresa: e, p_usuario: u || null, p_tipo: t, p_valor: v });
        }
        V.metas = await rpc('ventas_metas'); cerrarModal(); toast('Metas guardadas'); pintar();
      } catch (er) { $('vmErr').textContent = er.message; $('vmOk').disabled = false; }
    };
  }

  // ---------- exportación ----------
  const cdn = (src, g) => window[g] ? Promise.resolve(window[g]) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(window[g]); s.onerror = () => no(new Error('No se pudo cargar la librería de exportación')); document.head.appendChild(s); });
  const titulo = c => `Ventas ${V.emp ? empNom(V.emp) : 'MERCADÍAS y VET MI REBAÑO'}${V.caja ? ' · caja ' + ((E.usuarios_pos.find(u => u.id === V.caja) || {}).nombre || '') : ''} · ${ddmm(c.d)} – ${ddmm(c.h)}`;
  async function exportar(fmt) {
    const c = calc(), gen = new Date().toLocaleString('es-CO'), dia = c.S.filter(x => x.v !== undefined).map(x => [ddmm(x.f), DIA[pd(x.f).getDay()], x.v == null ? '' : Math.round(x.v)]);
    const cajas = porCaja(c).sort((a, b) => b.venta - a.venta).map(o => [o.caja, empNom(o.emp), o.n, Math.round(o.venta), +o.part.toFixed(2), Math.round(o.prom), o.crec == null ? '' : +o.crec.toFixed(2)]);
    const det = c.R.filter(r => r.fecha >= c.d && r.fecha <= c.h).map(r => [ddmm(r.fecha), empNom(r.empresa_id), r.caja, Math.round(r.venta), r.sin_venta ? 'sí' : '', r.conteo_reg ? Math.round(r.dif || 0) : 'sin conteo']);
    const nom = 'ventas_' + c.d + '_' + c.h;
    try {
      if (fmt === 'csv') { const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"'; const txt = [[titulo(c)], ['Generado', gen], [], ['Fecha', 'Empresa', 'Caja', 'Venta', 'Sin venta', 'Descuadre'], ...det].map(r => r.map(q).join(';')).join('\n'); descargar(new Blob(['\ufeff' + txt], { type: 'text/csv' }), nom + '.csv'); }
      else if (fmt === 'xlsx') { const X = await cdn('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'XLSX'); const wb = X.utils.book_new();
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([[titulo(c)], ['Generado', gen], [], ['Indicador', 'Valor'], ['Ventas del periodo', Math.round(c.tot)], ['Periodo de comparación', c.hayC ? Math.round(c.totC) : 'Sin datos'], ['Promedio diario', Math.round(c.prom)], ['Mediana diaria', Math.round(c.med)], ['Días con arqueos', c.conD.length], ['Proyección probable', Math.round(c.proy.prob)], ['Meta', c.meta ? Math.round(c.meta) : 'Sin meta'], ['Acumulado del año', Math.round(c.acumY)]]), 'Indicadores');
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Fecha', 'Día', 'Venta'], ...dia]), 'Por fecha');
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Caja', 'Empresa', 'Días', 'Venta', 'Participación %', 'Prom. día activo', 'Var. %'], ...cajas]), 'Por caja');
        X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Fecha', 'Empresa', 'Caja', 'Venta', 'Sin venta', 'Descuadre'], ...det]), 'Detalle');
        X.writeFile(wb, nom + '.xlsx'); }
      else if (fmt === 'png') { const h2c = await cdn('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas'); const el = document.createElement('div'); el.className = 'vpng';
        const H = hallazgos(c);
        el.innerHTML = `<div style="font-size:13px;opacity:.8">${esc(titulo(c))}</div><div style="font-size:40px;font-weight:800;margin:6px 0">${COP(c.tot)}</div><div>${c.hayC ? fpct(pct(c.tot, c.totC)) + ' vs. comparación' : ''}</div>
          <div class="vk" style="margin-top:14px">${kpi('Promedio diario', COP(c.prom), '', '')}${kpi('Mejor día', c.mejor ? COP(c.mejor.v) : '—', c.mejor ? fcorta(c.mejor.f) : '', '')}${kpi('Días con arqueos', c.conD.length + '', '', '')}${kpi('Proyección', COP(c.proy.prob), '', '')}</div>
          <div style="margin-top:12px">${porCaja(c).sort((a, b) => b.venta - a.venta).slice(0, 6).map(o => `<div class="linea"><span>${esc(o.caja)} · ${esc(empNom(o.emp))}</span><b>${COP(o.venta)} · ${o.part.toFixed(1).replace('.', ',')} %</b></div>`).join('')}</div>
          <div style="margin-top:10px;font-size:13px">${[...H.pos, ...H.ale].slice(0, 4).map(x => '• ' + x).join('<br>')}</div><div style="margin-top:10px;font-size:11px;opacity:.7">Generado ${gen}</div>`;
        document.body.appendChild(el); const cv = await h2c(el, { backgroundColor: '#ffffff', scale: 2 }); el.remove(); cv.toBlob(b => descargar(b, nom + '.png'), 'image/png'); }
      else if (fmt === 'pdf') { const w = window.open('', '_blank'); if (!w) { toast('Permite las ventanas emergentes para generar el PDF'); return; }
        const css = [...document.querySelectorAll('style')].map(s => s.outerHTML).join('');
        w.document.write(`<html><head><title>${esc(titulo(c))}</title>${css}<style>body{background:#fff;padding:18px}.vbar,.vtabs,.vseg,[data-vact],button.link{display:none!important}.card{break-inside:avoid;box-shadow:none}</style></head><body><h1 style="margin:0">${esc(titulo(c))}</h1><p class="muted">Informe ejecutivo · generado ${gen}</p>${kpis(c)}<div class="card"><h2>Evolución diaria</h2>${grafico(c)}</div><div class="card"><h2>Ranking de cajas</h2>${ranking(c, true)}</div><div class="card"><h2>Comparativo mensual</h2>${mensual(c)}</div><div class="card"><h2>Proyección</h2>${bloqueProy(c)}</div><div class="card"><h2>Hallazgos</h2>${bloqueHallazgos(c)}</div><script>setTimeout(()=>print(),600)<\/script></body></html>`); w.document.close(); }
    } catch (e) { toast(e.message); }
  }
  function descargar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

  window.cargarVentas = () => cargar();
})();
