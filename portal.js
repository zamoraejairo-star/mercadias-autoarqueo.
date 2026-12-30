/* Portal del colaborador: encabezado, Inicio con "Mis pendientes de hoy", navegación adaptable y modo "Ver como".
   No crea formularios ni reglas nuevas: usa los datos y las acciones que ya tiene cada módulo. */
(function () {
  // ---- Iconos (trazos de Lucide, licencia ISC) ----
  const P = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    mov: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    calc: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
    ok: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    circ: '<circle cx="12" cy="12" r="10"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    clip: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    cam: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  };
  window.IC = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.circ}</svg>`;
  const pintarIconos = (root = document) => root.querySelectorAll('i[data-ic]').forEach(i => { if (!i.firstChild) i.innerHTML = IC(i.dataset.ic); });
  pintarIconos();
  $('navLogo').innerHTML = IC('store');

  // ---- Sesión "Ver como" ----
  if (VISTA) {
    const b = document.createElement('div'); b.className = 'vbanner'; b.id = 'vBanner'; document.body.classList.add('vista');
    b.innerHTML = `<span>${IC('eye')} <b>Ver como</b> · <span id="vbNom">empleado</span> · solo lectura: nada se guarda ni se marca como leído</span><button type="button" id="vbSalir">Salir de la vista</button>`;
    document.body.prepend(b); $('vbSalir').onclick = () => salir(false);
  }

  // ---- Navegación ----
  const irA = p => { const b = document.querySelector(`#nav button[data-p="${p}"]`); if (b && !b.classList.contains('hidden')) { b.click(); return true; } return false; };
  window.portalIrA = irA;
  $('bHome').onclick = () => irA('pInicio');
  $('crumbHome').onclick = () => irA('pInicio');
  $('nvAvisos').onclick = () => $('bAvisos').click();
  $('nvAyuda').onclick = () => $('bTour').click();
  $('nvSalir').onclick = () => $('bSalir').click();
  const TIT = { pMov: 'Movimientos', pAsis: 'Asistencia', pArq: 'Autoarqueo', pDesp: 'Desprendible' };
  window.portalPanel = p => {
    $('crumb').classList.toggle('hidden', p === 'pInicio');
    const b = document.querySelector(`#nav button[data-p="${p}"] .lbl`);
    $('crumbTit').textContent = b ? b.textContent : (TIT[p] || '');
    if (p === 'pInicio') pintarInicio(true);
  };
  // La clase "portal" activa el diseño con menú (inferior en celular, lateral en tablet y computador)
  const vista0 = window.vista;
  window.vista = function (v) { vista0(v); document.body.classList.toggle('portal', v === 'vInicio'); };
  // Encabezado que se contrae al desplazarse (celular)
  let ultY = 0;
  window.addEventListener('scroll', () => { const y = window.scrollY; if (Math.abs(y - ultY) < 6) return; ultY = y; $('hdr').classList.toggle('compacto', y > 40); }, { passive: true });

  // ---- Utilidades ----
  const nomCorto = n => String(n || '').trim().split(/\s+/)[0] || '';
  const inic = n => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const t = x => x ? new Date(x).getTime() : null;
  const hhmm = ms => { const m = Math.floor(ms / 60000); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const fechaC = f => new Date(f + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
  function trabajadoMs(j) {
    if (!j || !j.entrada) return 0;
    const fin = t(j.salida) || Date.now(); let ms = fin - t(j.entrada);
    [[j.sal_r1, j.lle_r1], [j.sal_r2, j.lle_r2]].forEach(([a, b]) => { if (a) ms -= ((t(b) || fin) - t(a)); });
    return Math.max(0, ms);
  }
  function estadoJornada() {
    const j = asis && asis.jornada;
    if (asis && asis.descanso && !(j && j.entrada)) return { k: 'desc', txt: 'Día de descanso', cls: 'gris' };
    if (!j || !j.entrada) return { k: 'sin', txt: 'Jornada sin iniciar', cls: 'pend' };
    if (j.salida) return { k: 'fin', txt: 'Jornada finalizada', cls: 'ok' };
    if ((j.sal_r1 && !j.lle_r1) || (j.sal_r2 && !j.lle_r2)) return { k: 'rec', txt: 'En receso', cls: 'inf' };
    return { k: 'cur', txt: 'Jornada en curso', cls: 'ok' };
  }
  const empresasTxt = () => (cfg.empresas || []).map(e => e.nombre).join(' · ');

  // ---- Datos de resumen que no carga ningún módulo al entrar (se piden solo para el Inicio) ----
  const INI = { t: 0, desc: null, desp: null, disp: null, cargando: false };
  async function cargarIni(forzar) {
    if (!token || !cfg || INI.cargando || (!forzar && Date.now() - INI.t < 60000)) return;
    INI.cargando = true;
    const q = [];
    q.push(puede('arq') || mod('arq') === 'ver' ? rpc('desc_resumen', { p_token: token }).then(r => INI.desc = r).catch(() => { }) : null);
    if (mod('desp') !== 'no' && esEmp()) {
      q.push(rpc('desp_mis', { p_token: token }).then(r => INI.desp = r).catch(() => { }));
      q.push(rpc('desp_disponible', { p_token: token }).then(r => INI.disp = r).catch(() => { }));
    }
    if (marcaAsis() && !CB) q.push(rpc('asis_cajas_entrada', { p_token: token }).then(x => { CB = x; }).catch(() => { }));
    if (marcaAsis() && !asis) q.push(rpc('asis_estado', { p_token: token }).then(x => { asis = x; }).catch(() => { }));
    await Promise.all(q.filter(Boolean));
    INI.t = Date.now(); INI.cargando = false; pintarInicio();
  }

  // ---- Encabezado ----
  function pintarHeader() {
    $('avatar').textContent = inic(cfg.nombre);
    $('nombreCorto').textContent = nomCorto(cfg.nombre);
    $('hdrEmp').textContent = [empresasTxt(), esDir() ? (esEmp() ? 'Directivo y colaborador' : 'Directivo') : 'Colaborador'].filter(Boolean).join(' · ');
    const emps = (cfg.empresas || []).map(e => e.nombre.toUpperCase());
    $('navMarca').textContent = emps.length === 1 ? (/REBA/.test(emps[0]) ? 'Mi Rebaño' : /MERCAD/.test(emps[0]) ? 'MERCADÍAS' : cfg.empresas[0].nombre) : 'Mi portal';
    if ($('vbNom')) $('vbNom').textContent = cfg.nombre;
    const ch = [], cj = CB && CB.declarada && (CB.cajas || []).find(x => x.usuario_id === CB.declarada.usuario_id);
    if (cj) ch.push(`<span class="chipH">${IC('store')} Caja ${esc(cj.caja)}${(cfg.empresas || []).length > 1 ? ' · ' + esc(cj.empresa || '') : ''}</span>`, `<span class="chipH">${IC('ok')} Base declarada: <b>${COP(CB.declarada.base)}</b></span>`);
    if (window.MIS_TOL != null && (puede('arq') || mod('arq') === 'ver')) ch.push(`<span class="chipH">${IC('shield')} Tolerancia de descuadre: <b>${COP(window.MIS_TOL)}</b></span>`);
    if (marcaAsis() && asis) { const e = estadoJornada(); ch.push(`<span class="chipH ${e.cls === 'pend' ? 'amb' : ''}">${IC('clock')} ${e.txt}</span>`); }
    $('hdrChips').innerHTML = ch.join('');
    // Caja del día en celular
    const box = $('iniCaja');
    box.classList.toggle('hidden', !cj);
    if (cj) box.innerHTML = `<div class="cj">${IC('store')} <b style="font-size:20px">Caja ${esc(cj.caja)}</b>${(cfg.empresas || []).length > 1 && cj.empresa ? ` <span style="font-size:14px">· ${esc(cj.empresa)}</span>` : ''}</div>
      <div class="cjg"><div><small>Base declarada</small><b>${COP(CB.declarada.base)}</b></div><div><small>Tolerancia de descuadre</small><b>${window.MIS_TOL != null ? COP(window.MIS_TOL) : '—'}</b></div></div>`;
  }

  // ---- Mis pendientes de hoy ----
  function pendientes() {
    const L = [], j = asis && asis.jornada, ir = (p, sel) => () => { irA(p); if (sel) setTimeout(() => { const el = document.querySelector(sel); if (el && el.offsetParent) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.animate && el.animate([{ boxShadow: '0 0 0 4px #C18B2866' }, { boxShadow: '0 0 0 0 #0000' }], { duration: 1600 }); } }, 250); };
    if (marcaAsis()) {
      if (asis && asis.descanso && !(j && j.entrada)) L.push({ e: 'done', t: 'Hoy descansas', s: 'Registrado como día de descanso', a: ir('pAsis') });
      else if (j && j.entrada) L.push({ e: 'done', t: 'Registrar entrada', s: 'Completado · ' + hora(j.entrada) });
      else if (asis) L.push({ e: 'pend', t: 'Registrar entrada', s: 'Marca tu entrada al llegar', a: ir('pAsis', '#asisAcciones') });
      if (cfg.req_caja && j && j.entrada && !j.salida && CB && (CB.cajas || []).length) {
        if (!CB.declarada && store.get('sinCaja_' + cfg.hoy)) L.push({ e: 'pend', t: 'Elegir caja de hoy', s: 'Omitido por ahora · si te toca usar caja, elígela aquí', est: 'Omitido', a: () => { store.del('sinCaja_' + cfg.hoy); irA('pAsis'); setTimeout(() => pedirCajaBase(true), 200); } });
        else if (CB.declarada) L.push({ e: CB.declarada.coincide === false ? 'val' : 'done', t: 'Declarar base de caja', s: (CB.declarada.coincide === false ? 'Novedad reportada · ' : 'Completado · ') + COP(CB.declarada.base) });
        else L.push({ e: 'pend', t: 'Declarar base de caja', s: 'Confirma tu caja y la base de hoy', a: () => { irA('pAsis'); setTimeout(() => pedirCajaBase(true), 200); } });
      }
      if (j && j.pendientes && Object.keys(j.pendientes).length) L.push({ e: 'val', t: 'Marcación por validar', s: 'El administrador debe validar una de tus horas', a: ir('pAsis', '#asisLineas') });
    }
    if (PD.confirmar) L.push({ e: 'aten', t: 'Confirmar recepción de dinero', s: `${PD.confirmar} entrega${PD.confirmar > 1 ? 's' : ''} por confirmar`, a: ir('pMov', '#cardConfirmar') });
    if (PD.rechazados) L.push({ e: 'aten', t: 'Corregir movimientos', s: `${PD.rechazados} movimiento${PD.rechazados > 1 ? 's' : ''} por corregir`, a: ir('pMov', '#cardRechazados') });
    const tr = (TRASP && TRASP.recibidos) || [];
    if (tr.length) L.push({ e: 'aten', t: 'Responder solicitud de arqueo', s: `Te piden hacer ${tr.length > 1 ? tr.length + ' arqueos' : 'un arqueo'}`, a: () => { const el = $('cardTrasp'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    if (puede('arq')) {
      (misPend || []).filter(x => x.hoy).forEach(x => { const tp = typeof trEnviado === 'function' && trEnviado(x);
        L.push({ e: tp ? 'val' : 'pend', t: `Realizar arqueo de caja ${x.caja}`, s: tp ? `Esperando que ${tp.a} acepte hacerlo` : ((cfg.empresas || []).length > 1 ? x.empresa + ' · ' : '') + 'Al cierre de la jornada', a: () => irArqueoCaja(`${x.empresa_id}|${x.usuario_id || ''}`) }); });
      (misPend || []).filter(x => !x.hoy && x.listo !== false).forEach(x => L.push({ e: 'venc', t: `Arqueo pendiente · caja ${x.caja}`, s: `Del ${fechaC(x.fecha)}`, est: 'Vencido', a: () => irA('pArq') }));
    }
    if (marcaAsis() && j && j.entrada) {
      if (j.salida) L.push({ e: 'done', t: 'Registrar salida', s: 'Completado · ' + hora(j.salida) });
      else L.push({ e: 'pend', t: 'Registrar salida definitiva', s: estadoJornada().k === 'rec' ? 'Estás en receso' : 'Jornada en curso', a: ir('pAsis', '#asisAcciones') });
    }
    const nAv = (typeof AVISOS !== 'undefined' ? AVISOS : []).filter(a => !a.leido).length;
    if (nAv) L.push({ e: 'pend', t: 'Leer avisos', s: `${nAv} aviso${nAv > 1 ? 's' : ''} sin leer`, a: () => $('bAvisos').click() });
    if (PD.sinrep) L.push({ e: 'val', t: 'Movimientos sin reportante', s: `Revisa si alguno de los ${PD.sinrep} es tuyo`, est: 'Revisar', a: ir('pMov', '#cardSinRep') });
    return L;
  }
  const EST = { done: ['ok', 'Completado'], pend: ['circ', 'Pendiente'], aten: ['alert', 'Requiere atención'], venc: ['alert', 'Vencido'], val: ['clock', 'Por validar'] };

  // ---- Inicio ----
  let accPend = [];
  window.pintarInicio = function (cargar) {
    if (!cfg || !token) return;
    pintarHeader();
    if (panel !== 'pInicio') return;
    if (cargar !== false) cargarIni(cargar === true && Date.now() - INI.t > 15000);
    // Bienvenida (computador)
    $('iniBienv').innerHTML = `<div class="bi-ic">${IC('store')}</div><div style="position:relative;z-index:1"><h2>Bienvenido a tu portal de autoservicio</h2><p>Gestiona tus movimientos, asistencia, arqueos y desprendibles en un solo lugar.</p><p style="font-size:14px">${esc(fechaTxt(cfg.hoy))}</p></div>`;
    // Pendientes
    const L = pendientes(), np = L.filter(x => x.e !== 'done').length; accPend = L;
    const pb = $('iniPend'); pb.classList.toggle('ok', !np);
    pb.innerHTML = `<div class="ph">${IC('clip')}<h2>Mis pendientes de hoy</h2><span class="pill ${np ? '' : 'ok'}">${np ? np + ' pendiente' + (np > 1 ? 's' : '') : 'Al día'}</span></div>
      <div style="margin-top:6px">${L.length ? L.map((x, i) => `<button type="button" class="pl ${x.e}" data-pi="${i}" ${x.a ? '' : 'tabindex="-1"'}><span class="pi">${IC(EST[x.e][0])}</span><span class="pt"><b>${esc(x.t)}</b><span>${esc(x.s || '')}</span></span><span class="pe">${esc(x.est || EST[x.e][1])}</span>${x.a ? `<span style="color:var(--gris)">${IC('chev')}</span>` : ''}</button>`).join('')
        : '<p class="muted" style="margin:8px 0 0">No tienes pendientes por ahora. ¡Buen trabajo!</p>'}</div>`;
    pb.querySelectorAll('[data-pi]').forEach(b => b.onclick = () => { const x = accPend[+b.dataset.pi]; if (x && x.a) x.a(); });
    // Tarjetas de los módulos
    const M = [];
    if (mod('mov') !== 'no') M.push(tarjetaMov());
    if (mod('asis') !== 'no') M.push(tarjetaAsis());
    if (mod('arq') !== 'no') M.push(tarjetaArq());
    if (mod('desp') !== 'no') M.push(tarjetaDesp());
    const box = $('iniMods'); box.innerHTML = M.map(m => m.h).join('');
    M.forEach(m => m.on && m.on(box));
    box.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => irA(b.dataset.ir));
  };
  const cab = (ic, tit, txt, kpi, p) => `<div class="mc-h"><span class="mc-ic">${IC(ic)}</span><div class="mc-t"><h3>${tit}</h3><p>${txt}</p></div>${kpi ? `<div class="mc-k">${kpi}</div>` : ''}<button type="button" class="ib" data-ir="${p}" aria-label="Abrir ${tit}" style="color:var(--gris);width:32px;height:32px;margin:-4px -6px 0 0">${IC('chev')}</button></div>`;

  function tarjetaMov() {
    if (esDir() && !esEmp()) return { h: `<div class="mc">${cab('users', 'Movimientos', 'Consulta los movimientos de tu equipo.', '', 'pMov')}<button class="btn" data-ir="pMov">Ver movimientos</button></div>` };
    const v = (hoyFilas || []).filter(r => !r.anulado && r.verificacion !== 'rechazado' && Number(r.valor) > 0);
    const mios = v.filter(r => r.reportante_id === cfg.id), sum = a => a.reduce((s, r) => s + Number(r.valor), 0);
    const ult = [...v].sort((a, b) => String(b.creado).localeCompare(String(a.creado))).slice(0, 4);
    const kpi = `<small>Hoy · visible</small><b>${COP(sum(v))}</b><span class="mini">${v.length} movimiento${v.length === 1 ? '' : 's'} · tuyos ${mios.length} (${COP(sum(mios))})</span>`;
    const bloq = movBloqueado(), btn = !puede('mov') ? `<button class="btn sec" data-ir="pMov">Ver movimientos</button>`
      : bloq ? `<button class="btn sec" data-ir="pAsis">${IC('lock')} Se habilita al marcar tu entrada</button>` : `<button class="btn" id="iniReg">${IC('plus')} Registrar movimiento</button>`;
    return {
      h: `<div class="mc mc-mov">${cab('mov', 'Movimientos', 'Reporta ingresos, egresos y otros movimientos de tu caja.', kpi, 'pMov')}${btn}
        ${ult.length ? `<div><b style="font-size:14px">Movimientos de hoy</b><table class="tl" style="margin-top:4px"><tr><th>Hora</th><th>Concepto · caja</th><th class="n">Valor</th></tr>${ult.map(r => `<tr><td>${hora(r.creado).replace(/\s?([ap])\.\s?m\./, ' $1m')}</td><td style="white-space:normal">${esc(r.tipo)}${r.usuario ? ' · ' + esc(r.usuario) : ''}${r.reportante_id !== cfg.id ? `<br><span class="muted" style="font-size:11px">reportó ${esc(nomCorto(r.reportante))}</span>` : ''}</td><td class="n">${COP(r.valor)}${r.tiene_foto ? ` <span class="muted" title="Con soporte">${IC('cam')}</span>` : ''}</td></tr>`).join('')}</table></div>` : ''}</div>`,
      on: box => { const b = box.querySelector('#iniReg'); if (b) b.onclick = () => $('bRegistrar').click(); }
    };
  }
  function tarjetaAsis() {
    if (!esEmp()) return { h: `<div class="mc">${cab('users', 'Asistencia del equipo', 'Revisa la asistencia de tu equipo.', '', 'pAsis')}<button class="btn" data-ir="pAsis">Ver asistencia</button></div>` };
    if (mod('asis') !== 'editar') return { h: `<div class="mc">${cab('clock', 'Asistencia', 'Consulta tu asistencia registrada.', '', 'pAsis')}<button class="btn sec" data-ir="pAsis">Ver asistencia</button></div>` };
    const j = asis && asis.jornada, e = estadoJornada(), ms = trabajadoMs(j), ref = Number(cfg.jornada_ref) || 0, pct = ref ? Math.min(100, Math.round(ms / (ref * 3600e3) * 100)) : 0;
    const kpi = `<small>Tiempo trabajado</small><b id="iniReloj">${hhmm(ms)}</b><span class="mini">${ref ? pct + '% de tu jornada de referencia (' + String(ref).replace('.', ',') + ' h)' : ''}</span>${ref ? `<div class="bar" style="margin-top:6px"><div style="width:${pct}%"></div></div>` : ''}`;
    const lin = j ? [['login', 'Entrada', j.entrada], ['coffee', 'Receso', j.sal_r1 ? hora(j.sal_r1) + (j.lle_r1 ? ' – ' + hora(j.lle_r1) : ' · en curso') : null], ['logout', 'Salida', j.salida]]
      .map(([ic, n, v]) => `<div class="kv"><span>${IC(ic)} ${n}</span><b>${v ? (n === 'Receso' ? v : hora(v)) : '—'}</b></div>`).join('') : '';
    const acc = { sin: 'Registrar entrada', cur: 'Ir a marcar receso o salida', rec: 'Regresar de receso', fin: 'Ver mi jornada', desc: 'Ver asistencia' }[e.k];
    return { h: `<div class="mc">${cab('clock', 'Asistencia', 'Registra tu jornada de trabajo, recesos y salida.', kpi, 'pAsis')}
      <div><span class="st ${e.cls}">${e.txt}</span></div>${lin ? `<div>${lin}</div>` : ''}
      <button class="btn ${e.k === 'fin' || e.k === 'desc' ? 'sec' : ''}" id="iniAsis">${acc}</button></div>`,
      on: box => { box.querySelector('#iniAsis').onclick = () => { irA('pAsis'); setTimeout(() => { const el = $('asisAcciones'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 250); }; } };
  }
  function tarjetaArq() {
    const hoyT = puede('arq') ? (misPend || []).filter(x => x.hoy) : [], d = INI.desc;
    const kpi = hoyT.length ? `<small>Arqueo de hoy</small><span class="st pend" style="margin-top:4px">Pendiente</span>` : puede('arq') ? `<small>Arqueo de hoy</small><span class="st ok" style="margin-top:4px">Sin pendientes</span>` : '';
    const caja = hoyT.length ? `<div style="background:var(--ambarc);border:1px solid #F1DDB0;border-radius:14px;padding:12px"><small style="color:var(--ambar);font-weight:700">Te corresponde hoy${hoyT.length > 1 ? ` · ${hoyT.length} cajas` : ''}</small>
        <div style="font-size:18px;font-weight:800;margin:2px 0 8px">${hoyT.map(x => esc(x.caja)).join(', ')}${(cfg.empresas || []).length > 1 ? ` · ${esc(hoyT[0].empresa)}` : ''}</div>
        <button class="btn" id="iniArq">${IC('calc')} Realizar arqueo${hoyT.length === 1 ? ' de caja ' + esc(hoyT[0].caja) : ''}</button></div>` : '';
    const res = d ? `<div class="ph" style="margin-top:2px"><b style="flex:1">Mis resultados del mes</b><button class="link" data-ir="pArq" style="font-size:13px">Ver detalle ›</button></div>
        <div class="fs"><div class="f"><small>Faltantes (${d.n_faltantes || 0})</small><b>${COP(d.faltantes)}</b></div><div class="s"><small>Sobrantes (${d.n_sobrantes || 0})</small><b>${COP(d.sobrantes)}</b></div></div><div class="muted" style="font-size:12px">De tu nómina solo se descuentan los faltantes${+d.pendientes ? ' y los arqueos sin hacer' : ''}; los sobrantes no.</div>
        ${+d.pendientes ? `<div class="kv"><span>Arqueos sin hacer o sin conteo (${d.n_pendientes})</span><b>${COP(d.pendientes)}</b></div>` : ''}` : (INI.t ? '' : '<div class="skel"></div><div class="skel" style="width:60%"></div>');
    return { h: `<div class="mc">${cab('calc', 'Autoarqueo', 'Realiza el arqueo de tu caja y consulta tu historial.', kpi, 'pArq')}${caja}${res}
      ${!hoyT.length ? `<button class="btn sec" data-ir="pArq">Ir a Autoarqueo</button>` : ''}</div>`,
      on: box => { const b = box.querySelector('#iniArq'); if (b) b.onclick = () => irArqueoCaja(`${hoyT[0].empresa_id}|${hoyT[0].usuario_id || ''}`); } };
  }
  function tarjetaDesp() {
    if (!esEmp()) return { h: `<div class="mc">${cab('users', 'Nómina', 'Consulta la nómina de tu equipo.', '', 'pDesp')}<button class="btn" data-ir="pDesp">Ver nómina</button></div>` };
    const L = (INI.desp || []).slice().sort((a, b) => b.periodo.slice(0, 7).localeCompare(a.periodo.slice(0, 7)) || a.periodo.length - b.periodo.length);
    const m = L.find(x => !x.periodo.endsWith('-L')), liq = L.find(x => x.periodo.endsWith('-L')), dp = INI.disp;
    const kpi = m ? `<small>${esc(mesTxt(m.periodo).replace(/^\w/, c => c.toUpperCase()))}</small><b>${COP((m.datos || {}).neto)}</b><span class="st ${(m.datos || {}).borrador ? 'pend' : 'ok'}" style="margin-top:4px">${(m.datos || {}).borrador ? 'Borrador · mes en curso' : 'Mes cerrado'}</span>` : (INI.t ? '' : '<div class="skel" style="width:90px"></div>');
    return { h: `<div class="mc">${cab('wallet', 'Desprendible', 'Consulta tu salario, prestaciones y pagos registrados.', kpi, 'pDesp')}
      ${liq || dp ? `<div>${liq ? `<div class="kv"><span>${IC('file')} ${esc((liq.datos || {}).title || 'Liquidación de prestaciones')}<br><span class="muted" style="font-size:12px">${esc(mesTxt(liq.periodo.slice(0, 7)))}</span></span><b>${COP((liq.datos || {}).neto)}</b></div>` : ''}
        ${dp ? `<div class="kv"><span>${IC('wallet')} Adelanto disponible<br><button class="link" data-ir="pDesp" style="font-size:12px">Ver cómo se calcula ›</button></span><b>${COP(dp.disponible)}</b></div>` : ''}</div>` : ''}
      <button class="btn" data-ir="pDesp">${IC('file')} Ver desprendible</button>
      <button class="btn sec" id="iniPag">${IC('plus')} Reportar pago recibido</button></div>`,
      on: box => { box.querySelector('#iniPag').onclick = () => { irA('pDesp'); const k = setInterval(() => { const b = $('prAbrir'); if (b) { clearInterval(k); b.click(); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 150); setTimeout(() => clearInterval(k), 6000); }; } };
  }
  // El reloj de la jornada se actualiza solo con las marcaciones registradas (no se inventan horas)
  setInterval(() => { const el = $('iniReloj'); if (el && panel === 'pInicio' && asis) el.textContent = hhmm(trabajadoMs(asis.jornada)); }, 20000);
  // Al volver a la app, se refrescan los pendientes
  document.addEventListener('visibilitychange', () => { if (!document.hidden && token && panel === 'pInicio') { cargarIni(true); } });
  // Si la app ya había arrancado antes de cargar este archivo, se aplica el diseño ahora
  document.body.classList.toggle('portal', !$('vInicio').classList.contains('hidden'));
  if (cfg) { try { aplicarPerfil(); aplicarModulos(); } catch (e) { } }
})();
