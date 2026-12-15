// Bron.uz — push bildirishnoma yuboruvchi funksiya (Supabase Edge Function, nomi: push)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

// ==== DECIDE-BOSHI ====
function decide(op, n, o, ownerId) {
  const out = [], d = n.data || {}, od = (o && o.data) || {}, c = n.coll, cl = n.client_id;
  if (!["B", "R", "BO"].includes(c)) return out;
  const byClient = !!(cl && cl !== ownerId);
  const tag = c + "-" + (d.grp || n.id);
  const add = (to, title, body, t) => { if (to) out.push({ to, title, body: String(body || "").slice(0, 160), tag: tag + (t || "") }); };
  if (op === "INSERT") {
    if (!byClient) return out;
    if (c === "BO") add(ownerId, "🛎 Yangi buyurtma", (d.label || "") + ": " + (d.items || []).map(x => x.q + "× " + x.n).join(", "), "-new");
    else add(ownerId, "📅 Yangi bron", (d.cn || "Mijoz") + " · " + (d.what || "") + " · " + (d.d || "") + " " + (d.tm || ""), "-new");
    return out;
  }
  if (d.st !== od.st && d.st) {
    if (String(d.st).startsWith("Bekor")) { if (byClient) add(ownerId, "❌ Bron bekor qilindi", (d.cn || "Mijoz") + " · " + (d.what || "") + " · " + (d.d || "") + " " + (d.tm || ""), "-" + d.st); }
    else if (byClient) add(cl, c === "BO" ? "🛎 Buyurtma: " + d.st : "🔔 " + (d.n || "Bron") + ": " + d.st, (d.what || d.label || ""), "-" + d.st);
  }
  if (c !== "BO") {
    if (d.here && !od.here) add(ownerId, "📍 Mijoz yetib keldi", (d.cn || "Mijoz") + " · " + (d.what || ""), "-here");
    if (d.late && d.late !== od.late) add(ownerId, "⏰ Mijoz kechikadi (~" + d.late + " daq)", (d.cn || "Mijoz") + " · " + (d.what || ""), "-late");
  }
  const nc = (d.chat || []).length, oc = (od.chat || []).length;
  if (nc > oc) {
    const m = d.chat[nc - 1];
    if (m.f === "c") add(ownerId, "💬 " + (d.cn || "Mijoz"), m.t, "-chat" + nc);
    else if (m.f === "o" && byClient) add(cl, "💬 " + (d.n || "Joy egasi"), m.t, "-chat" + nc);
  }
  return out;
}
// ==== DECIDE-OXIRI ====

Deno.serve(async (req) => {
  if (req.headers.get("x-bron-key") !== Deno.env.get("PUSH_KEY")) return new Response("no", { status: 401 });
  try {
    const p = await req.json();
    const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
    webpush.setVapidDetails("mailto:info@bron.uz", Deno.env.get("VAPID_PUBLIC"), Deno.env.get("VAPID_PRIVATE"));
    const { data: v } = await db.from("venues").select("owner_id").eq("id", p.new.venue_id).maybeSingle();
    const msgs = decide(p.op, p.new, p.old, v && v.owner_id);
    console.log("LOG op=" + p.op + " coll=" + p.new.coll + " ega=" + (v && v.owner_id) + " mijoz=" + p.new.client_id + " xabarlar=" + msgs.length);
    for (const m of msgs) {
      const { data: subs } = await db.from("push_subs").select("endpoint,p256dh,auth").eq("user_id", m.to);
      console.log("LOG kimga=" + m.to + " obunalar=" + (subs || []).length + " sarlavha=" + m.title);
      for (const s of subs || []) {
        try {
          const r = await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title: m.title, body: m.body, tag: m.tag }), { TTL: 3600 });
          console.log("LOG yuborildi status=" + r.statusCode);
        } catch (e) {
          console.log("LOG XATO status=" + e.statusCode + " " + String(e.body || e.message).slice(0, 300));
          if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
        }
      }
    }
    return new Response("ok");
  } catch (e) { return new Response("xato: " + e, { status: 500 }); }
});
