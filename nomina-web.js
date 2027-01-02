/* Puente entre la app de nómina y el aplicativo web (Supabase).
   - Guarda las colecciones de la nómina en el esquema nomina (solo administrador).
   - Trae las marcas de asistencia y calcula recargos y horas extra, que quedan por aprobar.
   - Trae los movimientos "Adelanto Nomina" como adelantos de salario. */
const SB_URL = "https://qmqutxdshqnwvejjkojm.supabase.co", SB_KEY = "sb_publishable_qEey-A0qjyy2vVBr3kbEew_gCAZM4cO";
const MARCAS_DESDE = "2026-12-21";
// Dentro del panel usa la misma sesión del administrador; abierta sola, lee la sesión guardada por el panel
const sbc = (() => { try { if (window.parent !== window && window.parent.sbAdmin) return window.parent.sbAdmin; } catch (e) { }
  return window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: "mov-admin-auth" } }); })();
let WEB = { empleados: [], marcas: [], adelantos: [], docs: {} }, webP = null, webPostHecho = false;

async function webCargar() {
  const { data: { session } } = await sbc.auth.getSession();
  if (!session) throw { code: "auth" };
  const { data, error } = await sbc.rpc("nom_admin_cargar");
  if (error) throw (/NO_AUTORIZADO/.test(error.message) ? { code: "auth" } : error);
  WEB = { empleados: data.empleados || [], marcas: data.marcas || [], adelantos: data.adelantos || [], descansos: data.descansos || [], descuadres: data.descuadres || [], estrellas: data.estrellas || {}, desp_meses: data.desp_meses || [], docs: data.docs || {} };
}
function webGate(e) {
  const g = document.getElementById("webGate"); if (!g) return;
  g.hidden = false;
  g.querySelector("p").textContent = e && e.code === "auth"
    ? "Para ver y liquidar la nómina inicia sesión como administrador en el panel."
    : "No se pudo leer la nómina. Revisa tu conexión y recarga.";
}
const NOMDB = {
  collection: col => ({
    onSnapshot: (ok, bad) => {
      webP.then(() => {
        ok({ docs: (WEB.docs[col] || []).map(d => ({ id: d.id, data: () => { const x = { ...d }; delete x.id; return x; } })) });
        if (!webPostHecho) { webPostHecho = true; setTimeout(nomPost, 0); }
      }).catch(e => { webGate(e); bad(e); });
    }
  }),
  doc: path => {
    const i = path.indexOf("/"), col = path.slice(0, i), id = path.slice(i + 1);
    return {
      set: async body => { const { error } = await sbc.rpc("nom_admin_set", { p_col: col, p_id: id, p_data: body }); if (error) throw error; },
      delete: async () => { const { error } = await sbc.rpc("nom_admin_del", { p_col: col, p_id: id }); if (error) throw error; }
    };
  }
};
async function nomConectar() { webP = webCargar(); return NOMDB; }
async function webRecargar() {
  try { await webCargar(); } catch (e) { toast("No se pudo actualizar."); return; }
  Object.keys(S).forEach(col => { S[col] = (WEB.docs[col] || []).map(d => ({ ...d })); });
  nomPost(); toast("Datos actualizados");
}

/* ---- Contratos con varias empresas: cada contrato es una ficha propia ligada a la persona (personId) ---- */
const personaDe = e => (e && e.personId) || (e && e.id);
// Lo que pasa en una empresa va al contrato con esa empresa; si no tiene contrato con ella, al principal
function contratoPara(pid, empresa) {
  const up = s => String(s || "").trim().toUpperCase(), c = S.employees.find(e => e.personId === pid && !e.retiredOn && empresa && up(e.company) === up(empresa));
  return c ? c.id : pid;
}
const marcasDe = e => (WEB.marcas || []).filter(m => m.empleado_id === personaDe(e) && contratoPara(m.empleado_id, m.empresa) === e.id);
/* ---- marcas → días y horas ---- */
const horasPorAnio = e => Object.fromEntries(Object.entries(e.anios || {}).filter(([, v]) => v && +v.dayHrs).map(([k, v]) => [k, +v.dayHrs]));
const perfilDe = e => ({ restDow: e.restDow || [0], weekHrs: e.weekHrs || 42, dayHrs: e.dayHrs || 7, dayHrs2026: e.dayHrs2026 || 9, dayHrsY: horasPorAnio(e) });
// Un solo aplicativo: todo empleado activo del aplicativo tiene su ficha de nómina. Si falta, se crea sola con sus datos
// (salario en $0 y "datos por completar" hasta que se llenen salario, contrato y fecha de ingreso).
let autoPerfHecho = false;
function autoPerfiles() {
  if (autoPerfHecho || typeof persist !== "function") return; autoPerfHecho = true;
  const hoyS = today();
  sinPerfil().forEach(w => {
    const [nom, ...ape] = String(w.nombre || "").trim().split(/\s+/), prim = (WEB.marcas || []).filter(m => m.empleado_id === w.id).map(m => m.fecha).sort()[0] || hoyS;
    const dir = w.perfil === "directivo" || w.perfil === "ambos";
    persist("employees", { id: w.id, nombre: nom || w.nombre, apellido: ape.join(" "), doc: w.cedula || "", phone: cleanPhone(w.whatsapp || ""), waUser: "", tg: "",
      company: (w.empresas && w.empresas[0]) || (S.companies && S.companies[0]) || "", cargo: dir ? "Directivo" : "Cajero", ctype: "fijo", salary: 0, hire: prim, cStart: prim, cEnd: "",
      restDow: [], restAllow: 0, weekHrs: 42, dayHrs: 7, dayHrs2026: 9, cuadre: !dir, noAux: false, aportes: false, pensionado: false, vacTaken: 0,
      bank: "", account: "", eps: "", pension: "", caja: "", fces: "", email: "", rh: "", photo: "", pendDatos: true,
      notes: "Ficha creada automáticamente desde el aplicativo: completa salario, tipo de contrato y fecha de ingreso.", createdAt: new Date().toISOString() }, true);
  });
}
function nomPost() {
  autoPerfiles();
  try { if (typeof autoProvCero === 'function') autoProvCero(); } catch (e) { }
  S.days = S.days.filter(d => !d._virt); S.pays = S.pays.filter(p => !p._virt);
  // Descuadres de los arqueos del aplicativo: solo faltantes, por empleado y mes (1.ª y 2.ª quincena). Los sobrantes no se descuentan.
  // Si registras a mano los descuadres de un mes en la nómina, ese valor manda.
  S.cuadres = (S.cuadres || []).filter(c => !c._virt);
  const cuW = {};
  // Todos los descuadres se suman al mes y se descuentan de inmediato (ver cuDiferido en la nómina)
  (WEB.descuadres || []).forEach(d => { const eid = contratoPara(d.empleado_id, d.empresa), k = eid + "_" + d.fecha.slice(0, 7), x = cuW[k] = cuW[k] || { empId: eid, ym: d.fecha.slice(0, 7), q1: 0, q2: 0, n: 0 };
    if (+d.fecha.slice(8, 10) <= 15) x.q1 += +d.valor; else x.q2 += +d.valor; x.n++; });
  Object.entries(cuW).forEach(([k, x]) => { if (S.cuadres.some(c => c.id === k)) return;
    S.cuadres.push({ id: k, empId: x.empId, ym: x.ym, amount: x.q1 + x.q2, q1: x.q1, q2: x.q2, n: x.n, at: new Date().toISOString(), _virt: true, _web: true }); });
  S.days.forEach(d => { delete d._calc; });
  const ids = new Set(S.employees.map(e => e.id));
  S.employees.forEach(e => {
    if (!isLabor(e)) return;
    const mE = marcasDe(e), calc = Recargos.calcular(mE, perfilDe(e), MARCAS_DESDE);
    Object.entries(calc).forEach(([d, r]) => {
      const id = dayKey(e.id, d), en = S.days.find(x => x.id === id);
      const m = mE.find(x => x.fecha === d);
      r.pendMarca = !!(m && m.pendientes && Object.keys(m.pendientes).length);
      // 2026: si trabajó menos que su jornada ordinaria de la ficha, las horas que faltan se descuentan solas
      const neg = d <= "2026-12-31" && !r.libre && !r.pendMarca && +r.tot > 0 ? Math.max(0, Math.round((jornadaDia(e, d) - +r.tot) * 100) / 100) : 0;
      if (en) {
        en._calc = r;
        if (en.kind === "work" && !en.hnegManual && !(+en.hneg)) { if (neg) { en.hneg = neg; en._hnegAuto = 1; } }
        // 2026: los días ya aprobados se recalculan con la jornada de 9 h (queda en el historial)
        if (en.aprobado && en.fromMarks && d <= "2026-12-31" && !en._rec26 && ["hed", "hen", "rn", "hd"].some(k => Math.round((+en[k] || 0) * 100) !== Math.round((+r[k] || 0) * 100))) {
          const n = { ...en, hed: r.hed, hen: r.hen, rn: r.rn, hd: r.hd, note: (en.note || "") + (/(jornada 2026)/.test(en.note || "") ? "" : " · recalculado con jornada 2026") };
          delete n._calc; en._rec26 = 1; try { persist("days", n, true); } catch (x) { }
        }
        return;
      }
      S.days.push({ id, empId: e.id, date: d, kind: "work", confirmed: true, hed: 0, hen: 0, rn: 0, hd: 0, hneg: neg, _hnegAuto: neg ? 1 : 0, note: "Marcas del aplicativo" + (neg ? " · " + neg + " h de menos (automático)" : ""), _virt: true, _calc: r });
    });
  });
  // Días sin ninguna marca (de quien registra asistencia en la app): cuentan como "Descansó", no como trabajados,
  // a menos que el administrador registre otra cosa en ese día (eso crea un día guardado que tiene prioridad).
  const hoyW = new Date(Date.now() - 5 * 3600e3), hoyS = hoyW.toISOString().slice(0, 10), tarde = hoyW.getUTCHours() >= 21;
  S.employees.forEach(e => {
    if (!isLabor(e)) return;
    const w = WEB.empleados.find(x => x.id === personaDe(e));
    if (!w || ((w.modulos || {}).asis || "editar") !== "editar") return;
    let d = [MARCAS_DESDE, (w.creado || "").slice(0, 10), e.hire || ""].sort().pop();
    for (; d < hoyS || (d === hoyS && tarde); d = addDays(d, 1)) {
      if (e.retiredOn && d > e.retiredOn) break;
      const id = dayKey(e.id, d);
      if (S.days.some(x => x.id === id)) continue;
      if (WEB.marcas.some(m => m.empleado_id === personaDe(e) && m.fecha === d)) continue;
      S.days.push({ id, empId: e.id, date: d, kind: "rest", confirmed: true, hed: 0, hen: 0, rn: 0, hd: 0, hneg: 0, note: (WEB.descansos || []).some(x => x.empleado_id === personaDe(e) && x.fecha === d) ? "El empleado declaró descanso · por confirmar en Asistencias" : "Sin marcas en el aplicativo · por confirmar en Asistencias", _virt: true, _sinMarca: true });
    }
  });
  WEB.adelantos.forEach(a => {
    if (!ids.has(a.empleado_id) || a.verificacion === "rechazado") return;
    S.pays.push({ id: "mov-" + a.id, empId: contratoPara(a.empleado_id, a.empresa), kind: "adelanto", concept: "salario", amount: +a.valor, date: a.fecha, period: a.fecha.slice(0, 7), method: "Efectivo", src: "caja",
      note: "Movimiento #" + a.id + " · " + a.empresa + (a.reportante ? " · lo registró " + a.reportante : "") + (a.verificacion === "por_verificar" ? " · falta que el empleado confirme" : ""), _virt: true });
  });
  render();
  clearTimeout(nomSyncInt._t); nomSyncInt._t = setTimeout(nomSyncInt, 1500);
}
/* ---- Desprendibles publicados y disponible para adelantos (lo que ve cada empleado en su aplicativo) ---- */
// Adelantos y pagos de nómina del mes, para que el empleado vea sus cuentas claras
function movsMes(e, ym) {
  const it = p => ({ fecha: p.date, valor: Math.round(+p.amount || 0), medio: p.method || "", nota: (p.note || "").replace(/^Movimiento #\d+ · /, "") });
  return {
    adelantosL: S.pays.filter(p => p.empId === e.id && p.kind === "adelanto" && (p.concept || "salario") === "salario" && (p.period || String(p.date).slice(0, 7)) === ym).sort((a, b) => a.date.localeCompare(b.date)).map(it),
    pagosL: S.pays.filter(p => p.empId === e.id && p.kind === "nomina" && p.period === ym).sort((a, b) => a.date.localeCompare(b.date)).map(it)
  };
}
function despLiquidacion(e, ym, finLiq, hoyS) {
  const S2 = snapOf(e), item = l => ({ label: l.label, detail: l.detail || "", amt: Math.round(+l.amt || 0) });
  const mk = (title, info, lines, neto, borrador, extra) => ({ title, company: e.company, info: [["Empleado", S2.name], ["Cédula", S2.doc || "—"], ["Cargo", S2.cargo || "—"], ...info],
    blocks: [{ name: "", groups: [{ name: "Devengados", neg: false, items: lines.filter(l => l.g === "dev").map(item) }, { name: "Deducciones y adelantos", neg: true, items: lines.filter(l => l.g === "ded").map(item) }] }],
    neto: Math.round(+neto || 0), borrador, causadoA: borrador ? hoyS : null, liquidacion: true, ...(extra || {}) });
  if (finLiq) return mk("Liquidación de contrato", [["Ingreso", fmtD(finLiq.hire || S2.hire)], ["Terminación", fmtD(finLiq.endDate)], ["Motivo", finLiq.motivo || "—"]], finLiq.lines, finLiq.neto, false, { pagado: Math.round(liqPaid(finLiq)), liqId: finLiq.id, liqPeriod: finLiq.period });
  const p = (typeof liqPeriods === "function" ? liqPeriods(e) : []).find(q => q.end.slice(0, 7) === ym && q.start <= hoyS);
  if (!p) return null;
  if (p.liq) return mk("Liquidación de prestaciones", [["Periodo liquidado", fmtD(p.start) + " → " + fmtD(p.end)], ["Motivo", p.rule || "Liquidación del periodo"]], p.liq.lines, p.liq.neto, false, { pagado: Math.round(liqPaid(p.liq)), liqId: p.liq.id, liqPeriod: p.liq.period });
  const r = liqPCalc(e, p.start, p.end);
  return mk("Liquidación de prestaciones", [["Periodo liquidado", fmtD(p.start) + " → " + fmtD(p.end)], ["Días", String(r.dT)], ["Motivo", p.rule || "Liquidación del periodo"]], r.lines, r.neto, true);
}
async function nomSyncInt() {
  try {
    const hoyS = today(), ymHoy = hoyS.slice(0, 7), meses = [];
    // Se preparan los desprendibles de todos los meses de 2026 en adelante; tú decides cuáles publicar a cada empleado
    for (let m = "2026-01"; m <= ymHoy; m = addMonthYM(m, 1)) meses.push(m);
    const web = new Set(WEB.empleados.map(x => x.id));
    const desp = [], disp = [];
    S.employees.forEach(e => {
      if (!web.has(personaDe(e)) || !e.hire) return;
      const per = personaDe(e), ctr = per === e.id ? "" : e.id;
      meses.forEach(ym => {
        if (ym > ymHoy || e.hire.slice(0, 7) > ym || (e.retiredOn && e.retiredOn.slice(0, 7) < ym)) return;
        const fin = S.liqs.find(l => l.empId === e.id && l.type === "final" && l.period === ym), men = S.liqs.find(l => l.empId === e.id && l.type === "mensual" && l.period === ym);
        // Desprendible de salario del mes (la liquidación de contrato ya trae el salario del mes si ese mes no se cerró aparte)
        let liq = men || (fin ? null : undefined), draft = false;
        if (liq === null) liq = fin;
        else if (!liq) { const m = monthCalc(e, ym); liq = { id: "draft", type: "mensual", empId: e.id, period: ym, date: hoyS, days: m.days, lines: m.lines, dev: m.dev, ded: m.ded, neto: m.neto, snap: snapOf(e) }; draft = true; }
        const d = slipModel(liq);
        desp.push({ empleado_id: per, contrato: ctr, periodo: ym, datos: { title: d.title, company: d.company, info: d.info, blocks: d.blocks.map(b => ({ name: b.name || "", groups: b.groups.map(g => ({ name: g.name, neg: !!g.neg, items: g.items.map(l => ({ label: l.label, detail: l.detail || "", amt: Math.round(+l.amt || 0) })) })) })),
          neto: Math.round(+d.neto || 0), pagado: Math.round(+d.paid || 0), borrador: draft, causadoA: draft && ym === ymHoy ? hoyS : null,
          cuentas: (q => ({ devengado: Math.round(q.dev), descuentos: Math.round(q.de), adelantos: Math.round(q.ad), descuadres: Math.round(q.cu), ...(q.extras != null ? { extras: Math.round(q.extras) } : {}), pagos: Math.round(q.paid), saldo: Math.round(q.saldo) }))(saldoInfo(e, ym)), ...movsMes(e, ym) } });
        // Desprendible de liquidación: el mes en que termina un periodo de prestaciones (diciembre, aniversario o fin de contrato), o la liquidación de contrato
        const liqD = fin && !men ? null : despLiquidacion(e, ym, fin || null, hoyS); if (liqD) desp.push({ empleado_id: per, contrato: ctr, periodo: ym + "-L", datos: liqD });
      });
      // Disponible para adelanto (mes en curso)
      if (!e.retiredOn && activeIn(e, ymHoy)) {
        // Saldo a cobrar del mes a hoy: devengado − descuentos − adelantos − descuadres − pagos de nómina
        const q = saldoInfo(e, ymHoy);
        disp.push({ empleado_id: per, contrato: ctr, valor: Math.max(0, Math.round(q.saldo)), detalle: { devengado: Math.round(q.dev), descuentos: Math.round(q.de), adelantos: Math.round(q.ad), descuadres: Math.round(q.cu), ...(q.extras != null ? { extras: Math.round(q.extras) } : {}), pagos: Math.round(q.paid), saldo: Math.round(q.saldo), ...movsMes(e, ymHoy) } });
      }
    });
    if (desp.length) await sbc.rpc("nom_admin_desp_guardar", { p: desp });
    if (disp.length) await sbc.rpc("nom_admin_disp_guardar", { p: disp });
  } catch (x) { console.warn("nomSync", x); }
}
window.nomSync = async meses => { if (meses) WEB.desp_meses = meses; await nomSyncInt(); };
const extraH = r => (r.rn || 0) + (r.hed || 0) + (r.hen || 0) + (r.hd || 0);
const calcIgual = (a, b) => a && b && ["rn", "hed", "hen", "hd"].every(k => Math.abs((+a[k] || 0) - (+b[k] || 0)) < 0.01);
function porAprobar() {
  return S.days.filter(d => d._calc && extraH(d._calc) > 0 && empById(d.empId) && (d._virt || (d.fromMarks && !calcIgual(d.calc, d._calc))))
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}
function valorHoras(e, date, h) { const a = dayAmts(e, { kind: "work", hed: h.hed, hen: h.hen, rn: h.rn, hd: h.hd }, date); return a.aHed + a.aHen + a.aRn + a.aDom; }
const hTxt = h => Recargos.fmtH(h) + " h";
const ext26 = r => (+r.hed || 0) + (+r.hen || 0) + (r.libre ? (+r.hd || 0) + (+r.rn || 0) : 0);
function lineasHoras(r, date) {
  if (date && date <= "2026-12-31") return ext26(r) > 0 ? "Horas extra (tarifa ordinaria, 2026): " + hTxt(ext26(r)) : "Jornada ordinaria";
  return [["rn", "Recargo nocturno (+35 %)"], ["hed", "Extra diurna (+25 %)"], ["hen", "Extra nocturna (+75 %)"], ["hd", "Dominical / festivo"]]
    .filter(([k]) => r[k] > 0).map(([k, l]) => l + ": " + hTxt(r[k])).join(" · ");
}
function sheetAprobar() {
  const L = porAprobar();
  openSheet("Horas por aprobar", L.length ? `<p class="hint">Calculadas con las marcas de entrada, recesos y salida. No suman en la nómina hasta que las apruebes. Puedes ajustar las horas antes de aprobar.</p>
    <div class="row-list">${L.map(d => { const e = empById(d.empId), r = d._calc, t = r.marcas;
      return `<button class="lrow" data-act="web-dia" data-id="${esc(d.id)}" type="button" style="text-align:left;display:block;width:100%"><b>${esc(fullName(e))}</b> · ${esc(dayLong(d.date))}${r.libre ? (r.festivo ? " · festivo" : " · descanso") : ""}
        <div class="muted" style="font-size:13px">${esc(t.in)}–${esc(t.out)}${t.b.length ? " · recesos " + t.b.map(x => x[0] + "–" + x[1]).join(", ") : ""} · ${hTxt(r.tot)} trabajadas</div>
        <div style="font-size:13px">${esc(lineasHoras(r, d.date))} · <b>${money(valorHoras(e, d.date, r))}</b>${d.fromMarks ? ' · <span style="color:var(--warn)">las marcas cambiaron después de aprobar</span>' : ""}${r.pendMarca ? ' · <span style="color:var(--warn)">marca pendiente de validar en Asistencias</span>' : ""}</div></button>`; }).join("")}</div>
    ${L.length > 1 ? '<div class="btns"><button class="btn primary" data-act="web-aprobar-todo" type="button">Aprobar todas como están</button></div>' : ""}`
    : '<p class="hint">No hay horas extra ni recargos pendientes. 🎉</p>');
}
function guardarAprob(d, h, ok) {
  const r = d._calc, t = r.marcas, base = d._virt ? {} : { ...d };
  ["_virt", "_calc"].forEach(k => delete base[k]);
  persist("days", { ...base, id: d.id, empId: d.empId, date: d.date, kind: "work", confirmed: true, hneg: +base.hneg || 0,
    hed: ok ? +h.hed || 0 : 0, hen: ok ? +h.hen || 0 : 0, rn: ok ? +h.rn || 0 : 0, hd: ok ? +h.hd || 0 : 0,
    note: ok ? "Horas aprobadas (marcas del aplicativo)" : "Horas no aprobadas (marcas del aplicativo)", fromMarks: true, aprobado: !!ok,
    aprobadoEn: new Date().toISOString(), calc: { tot: r.tot, rn: r.rn, hed: r.hed, hen: r.hen, hd: r.hd }, tIn: t.in, tOut: t.out,
    b1s: (t.b[0] || [])[0] || "", b1e: (t.b[0] || [])[1] || "", b2s: (t.b[1] || [])[0] || "", b2e: (t.b[1] || [])[1] || "" }, true);
  const nd = S.days.find(x => x.id === d.id); if (nd) nd._calc = r;
}
function sheetWebDia(id) {
  const d = S.days.find(x => x.id === id); if (!d || !d._calc) return;
  const e = empById(d.empId), r = d._calc;
  const f = (k, l) => `<label class="fld"><span>${l}</span><input data-h="${k}" inputmode="decimal" value="${r[k] || 0}"></label>`;
  openSheet(fullName(e) + " · " + fmtD(d.date), `<p class="hint">${esc(r.marcas.in)}–${esc(r.marcas.out)} · ${hTxt(r.tot)} trabajadas${r.libre ? (r.festivo ? " · festivo" : " · día de descanso") : ""}. Horas en decimales (1,5 = 1 h 30 min).</p>
    ${d.date <= "2026-12-31" ? `<p class="hint">2026: no hay recargos ni extra nocturna; todo lo que pase de la jornada se paga como hora extra a tarifa ordinaria (${hTxt(ext26(r))}).</p>` : ""}
    <div class="row2">${f("rn", "Recargo nocturno")}${f("hed", d.date <= "2026-12-31" ? "Horas extra" : "Extra diurna")}</div><div class="row2">${f("hen", "Extra nocturna")}${f("hd", "Dominical / festivo")}</div>
    <p class="hint" id="wdVal"></p>
    <div class="btns"><button class="btn primary" id="wdOk" type="button">Aprobar</button><button class="btn" id="wdNo" type="button">No aprobar</button></div>`, b => {
    const read = () => { const h = {}; b.querySelectorAll("[data-h]").forEach(i => h[i.dataset.h] = Math.max(0, Number(String(i.value).replace(",", ".")) || 0)); return h; };
    const upd = () => { $("#wdVal", b).innerHTML = "Valor a pagar: <b>" + money(valorHoras(e, d.date, read())) + "</b>"; };
    b.querySelectorAll("[data-h]").forEach(i => i.oninput = upd); upd();
    $("#wdOk", b).onclick = () => { guardarAprob(d, read(), true); toast("Horas aprobadas"); porAprobar().length ? sheetAprobar() : closeSheet(); render(); };
    $("#wdNo", b).onclick = () => { guardarAprob(d, {}, false); toast("Marcado como no aprobado"); porAprobar().length ? sheetAprobar() : closeSheet(); render(); };
  });
}
function sinPerfil() { return WEB.empleados.filter(w => w.activo && !S.employees.some(e => e.id === w.id)); }
function crearPerfilWeb(id) {
  const w = WEB.empleados.find(x => x.id === id); if (!w) return;
  window.__nextEmpId = id; sheetEmp(null);
  const [nom, ...ape] = w.nombre.split(" "), set = (s, v) => { const i = document.querySelector(s); if (i && !i.value) i.value = v || ""; };
  set("#eNom", nom); set("#eApe", ape.join(" ")); set("#eDoc", w.cedula); set("#ePhone", w.whatsapp);
  const co = document.querySelector("#eCo"); if (co && w.empresas && w.empresas[0]) [...co.options].forEach(o => { if (o.value === w.empresas[0]) co.value = o.value; });
}
function drawWebBar() {
  const bar = document.getElementById("webBar"); if (!bar) return;
  if (!ready() || !webPostHecho) { bar.innerHTML = ""; return; }
  const n = porAprobar().length, sp = sinPerfil();
  bar.innerHTML = `${n ? `<button class="btn sm" data-act="web-aprobar" type="button" style="border-color:var(--warn);color:var(--warn)">⏱ ${n} día${n > 1 ? "s" : ""} con horas por aprobar</button>` : ""}
    ${sp.map(w => `<button class="btn sm" data-act="web-perfil" data-id="${w.id}" type="button">👤 Crear perfil de nómina: ${esc(w.nombre)}</button>`).join("")}
    ${S.employees.filter(e => e.pendDatos && !e.retiredOn).map(e => `<button class="btn sm" data-act="web-completar" data-id="${e.id}" type="button" style="border-color:var(--warn);color:var(--warn)">⚠️ Completar ficha: ${esc(((e.nombre || "") + " " + (e.apellido || "")).trim())}</button>`).join("")}
    <button class="btn sm" data-act="web-recargar" type="button">↻ Actualizar</button>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (a === "web-aprobar") sheetAprobar();
  else if (a === "web-dia") sheetWebDia(b.dataset.id);
  else if (a === "web-perfil") crearPerfilWeb(b.dataset.id);
  else if (a === "web-completar") { const e = S.employees.find(x => x.id === b.dataset.id); if (e) sheetEmp(e.id); }
  else if (a === "web-recargar") webRecargar();
  else if (a === "web-aprobar-todo") { porAprobar().forEach(d => guardarAprob(d, d._calc, true)); toast("Horas aprobadas"); closeSheet(); render(); }
});

/* ---- Resumen para la pantalla de Inicio del panel ---- */
window.nomResumen = () => {
  if (!ready() || !webPostHecho) return null;
  const strip = h => String(h || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const d = taskData(), grupos = [];
  const suma = g => g.items.reduce((a, i) => a + (i.n || 1), 0);
  if (d.asist) grupos.push({ key: "asist", titulo: "Asistencia por registrar en nómina", n: suma(d.asist), ejemplo: strip(d.asist.items[0].t), tono: "bad" });
  if (d.pv) grupos.push({ key: "prov", titulo: "Aprovisionamiento por registrar", n: suma(d.pv), ejemplo: strip(d.pv.items[0].t), tono: "soon" });
  (d.cats || []).forEach(c => grupos.push({ key: c.key, titulo: strip(c.label), n: c.items.length, ejemplo: strip(c.items[0] && c.items[0].t), tono: c.tone }));
  return { horas: porAprobar().length, sinPerfil: sinPerfil().map(w => ({ id: w.id, nombre: w.nombre })), grupos };
};
window.nomAbrir = key => {
  if (key === "horas") return sheetAprobar();
  if (key && key.startsWith("perfil:")) return crearPerfilWeb(key.slice(7));
  const b = document.createElement("button"); b.dataset.act = "tasks"; b.dataset.w = key; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
};
