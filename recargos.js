/* Cálculo de recargos y horas extra a partir de las marcas de asistencia.
   Jornada ordinaria diaria del perfil (7 h por defecto) y la semanal del perfil (42 h por defecto, lunes a domingo);
   noche de 7 p. m. a 6 a. m.; en descanso semanal o festivo todo es dominical/festivo (diurno) o recargo nocturno. */
(function (g) {
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const FEST = {};
  function festivos(y) {
    if (FEST[y]) return FEST[y];
    const set = new Set(), fx = (m, d) => set.add(y + "-" + pad(m) + "-" + pad(d));
    const toMon = dt => { dt.setDate(dt.getDate() + ((8 - dt.getDay()) % 7)); return dt; };
    [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]].forEach(a => fx(...a));
    [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]].forEach(([m, d]) => set.add(iso(toMon(new Date(y, m - 1, d)))));
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), gg = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - gg + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1, E = new Date(y, mo - 1, da);
    const sh = n => { const t = new Date(E); t.setDate(t.getDate() + n); return t; };
    set.add(iso(sh(-3))); set.add(iso(sh(-2)));
    [39, 60, 68].forEach(n => set.add(iso(toMon(sh(n)))));
    return (FEST[y] = set);
  }
  const hmToMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  function pieces(t) {
    const a = hmToMin(t.in); let z = hmToMin(t.out); if (a == null || z == null) return [];
    if (z <= a) z += 1440;
    let segs = [[a, z]];
    (t.b || []).forEach(([s0, e0]) => {
      let p = hmToMin(s0), f = hmToMin(e0); if (p == null || f == null) return;
      if (p < a) p += 1440; if (f <= p) f += 1440;
      segs = segs.flatMap(([x, y]) => { const lo = Math.max(x, p), hi = Math.min(y, f); if (hi <= lo) return [[x, y]]; const r = []; if (lo > x) r.push([x, lo]); if (hi < y) r.push([hi, y]); return r; });
    });
    const out = [];
    segs.sort((p, q) => p[0] - q[0]).forEach(([x, y]) => {
      const cuts = [x]; [360, 1140, 1800, 2580].forEach(c => { if (c > x && c < y) cuts.push(c); }); cuts.push(y);
      for (let i = 0; i < cuts.length - 1; i++) { const m = cuts[i] % 1440; out.push({ d: (cuts[i + 1] - cuts[i]) / 60, night: m >= 1140 || m < 360 }); }
    });
    return out;
  }
  const esLibre = (perfil, fecha) => ((perfil && perfil.restDow) || [0]).includes(parse(fecha).getDay()) || festivos(parse(fecha).getFullYear()).has(fecha);
  /* marcas: [{fecha, entrada, salida, sal_r1, lle_r1, sal_r2, lle_r2}] de un empleado. Devuelve { fecha: {tot, rn, hed, hen, hd, libre, festivo} } */
  function calcular(marcas, perfil, desde) {
    const res = {}, wk = {}, limW = (perfil && +perfil.weekHrs) || 42, limD = (perfil && +perfil.dayHrs) || 7;
    /* 2026 (decisión de directivas): jornada acordada de 9 h diarias (o la del perfil para 2026), sin tope semanal;
       lo que pase de ahí es hora extra pagada como hora ordinaria */
    const es26 = f => f <= "2026-12-31", limDia_ = f => (perfil && perfil.dayHrsY && +perfil.dayHrsY[f.slice(0, 4)]) || (es26(f) ? ((perfil && +perfil.dayHrs2026) || 9) : limD), lim_ = f => es26(f) ? 1e9 : limW;
    marcas.filter(m => m.entrada && m.salida && (!desde || m.fecha >= desde)).sort((a, b) => a.fecha < b.fecha ? -1 : 1)
      .forEach(m => { const mon = addDays(m.fecha, -((parse(m.fecha).getDay() + 6) % 7)); (wk[mon] = wk[mon] || []).push(m); });
    Object.values(wk).forEach(list => {
      let ord = 0;
      list.forEach(m => {
        const t = { in: m.entrada, out: m.salida, b: [[m.sal_r1, m.lle_r1], [m.sal_r2, m.lle_r2]].filter(x => x[0] && x[1]) };
        const off = esLibre(perfil, m.fecha), r = { tot: 0, rn: 0, hed: 0, hen: 0, hd: 0 }; let dayOrd = 0; const limDia = limDia_(m.fecha), lim = lim_(m.fecha);
        pieces(t).forEach(p => {
          r.tot += p.d;
          if (off) { if (p.night) r.rn += p.d; else r.hd += p.d; return; }
          const o = Math.max(0, Math.min(p.d, limDia - dayOrd, lim - ord)); dayOrd += o; ord += o;
          const x = p.d - o; if (p.night) { r.rn += o; r.hen += x; } else r.hed += x;
        });
        ["tot", "rn", "hed", "hen", "hd"].forEach(k => r[k] = Math.round(r[k] * 100) / 100);
        r.libre = off; r.festivo = festivos(parse(m.fecha).getFullYear()).has(m.fecha); r.marcas = t;
        res[m.fecha] = r;
      });
    });
    return res;
  }
  const fmtH = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ":" + pad(m % 60); };
  g.Recargos = { calcular, festivos, pieces, fmtH, esLibre };
})(window);
