/* Luz ambiental: un brillo suave sigue al puntero sobre la tarjeta que tienes debajo (solo con mouse). */
(function () {
  try {
    if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var act = null, pend = false, ev = null;
    document.addEventListener('pointermove', function (e) {
      ev = e; if (pend) return; pend = true;
      requestAnimationFrame(function () {
        pend = false;
        var c = ev.target && ev.target.closest ? ev.target.closest('.card,.kpi,.tile') : null;
        if (act && act !== c) { act.style.removeProperty('--lx'); act.style.removeProperty('--ly'); }
        act = c; if (!c) return;
        var r = c.getBoundingClientRect();
        c.style.setProperty('--lx', (ev.clientX - r.left) + 'px');
        c.style.setProperty('--ly', (ev.clientY - r.top) + 'px');
      });
    }, { passive: true });
  } catch (e) { }
})();
