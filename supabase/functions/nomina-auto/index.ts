// Recalcula la nómina en el servidor con el mismo motor del panel (se descarga del sitio publicado),
// así los desprendibles y el disponible de adelantos quedan al día sin abrir el panel.
import { createClient } from "npm:@supabase/supabase-js@2";
import { parseHTML } from "npm:linkedom@0.18.5";
import { correrMotor } from "./motor.js";

const SITIO = "https://zamoraejairo-star.github.io/mercadias-autoarqueo./";
const hoyBogota = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  const token = req.headers.get("x-nom-token") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: ok } = await sb.rpc("nom_auto_inicio", { p_token: token });
  if (ok !== true) return new Response("no", { status: 401 });
  const t0 = Date.now(), logs: string[] = [];
  try {
    const v = "?t=" + Date.now();
    const [html, recargos, web] = await Promise.all(["nomina.html", "recargos.js", "nomina-web.js"].map(async f => {
      const r = await fetch(SITIO + f + v); if (!r.ok) throw new Error("No se pudo leer " + f); return r.text();
    }));
    const cliente = {
      auth: { getSession: async () => ({ data: { session: { user: { id: "servidor" } } } }) },
      rpc: async (fn: string, a: unknown) => { const r = await sb.rpc(fn, a as Record<string, unknown>); if (r.error) logs.push(fn + ": " + r.error.message); return r; },
    };
    const res = await correrMotor({ parseHTML, html, recargos, web, sb: cliente, hoyISO: hoyBogota(), log: (m: string) => logs.push(m) });
    const err = logs.filter(l => !/^warn/.test(l)).slice(0, 5).join(" | ") || null;
    await sb.rpc("nom_auto_fin", { p_token: token, p_error: err });
    return Response.json({ ok: true, ms: Date.now() - t0, ...res, logs: logs.slice(0, 10) });
  } catch (e) {
    await sb.rpc("nom_auto_fin", { p_token: token, p_error: String((e as Error)?.message || e).slice(0, 500) });
    return Response.json({ ok: false, error: String(e), logs: logs.slice(0, 10) }, { status: 500 });
  }
});
