// Kòmanse yon peman Lorens School via Tranzak (MonCash oswa NatCash).
// Pri a toujou soti nan tab "courses" la, pa nan sit la.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createTranzakPayment, cors, json } from "../_shared/tranzak.ts";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SEND_RETURN_URL = Deno.env.get("TRANZAK_SEND_RETURN_URL") === "true";
const SITE_URL = Deno.env.get("SITE_URL") || "https://zayden509.github.io/lekol-anliy/";

function newId() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint8Array(8));
  return "LS-" + Array.from(b, (x) => a[x % a.length]).join("");
}
const clean = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ success: false, message: "Method not allowed" }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    const method = clean(b.method, 10), plan = clean(b.plan, 4);
    const name = clean(b.name, 80), whatsapp = clean(b.whatsapp, 30), email = clean(b.email, 120).toLowerCase();
    if (!["moncash", "natcash"].includes(method)) return json({ success: false, message: "Chwazi MonCash oswa NatCash." }, 400);
    if (!["full", "two", "dep", "rest"].includes(plan)) return json({ success: false, message: "Plan an pa bon." }, 400);
    if (name.length < 2 || whatsapp.replace(/\D/g, "").length < 8 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      return json({ success: false, message: "Tcheke non, WhatsApp ak imèl ou." }, 400);

    let course_id = clean(b.course_id, 40), total = 0, amount = 0, promo: string | null = null, parent_id: string | null = null;
    if (plan === "rest") {
      parent_id = clean(b.parent_id, 12);
      const { data: parent } = await admin.from("orders").select("*").eq("id", parent_id).maybeSingle();
      if (!parent || parent.status !== "Peye" || parent.email !== email) return json({ success: false, message: "Nou pa jwenn premye peman an." }, 404);
      const { data: kids } = await admin.from("orders").select("paid").eq("parent_id", parent_id).eq("status", "Peye");
      const already = parent.paid + (kids || []).reduce((s: number, k: any) => s + k.paid, 0);
      course_id = parent.course_id; total = parent.total; amount = total - already;
      if (amount <= 0) return json({ success: false, message: "Fòmasyon sa a deja peye nèt." }, 400);
    } else {
      const { data: c } = await admin.from("courses").select("*").eq("id", course_id).neq("status", "off").maybeSingle();
      if (!c) return json({ success: false, message: "Fòmasyon sa a pa disponib." }, 404);
      let price = c.price;
      const code = clean(b.promo, 20).toUpperCase();
      if (code) {
        const { data: p } = await admin.from("promos").select("*").eq("code", code).eq("active", true).maybeSingle();
        if (p) { price = Math.round(price * (100 - p.pct) / 100); promo = code; }
      }
      total = price;
      if (plan === "full") amount = price;
      else if (plan === "two") { if (c.status !== "now") return json({ success: false, message: "Plan sa a pa disponib." }, 400); amount = Math.ceil(price / 2); }
      else { if (c.status !== "soon" || !c.deposit) return json({ success: false, message: "Rezèvasyon pa disponib pou fòmasyon sa a." }, 400); amount = Math.min(c.deposit, price); }
    }
    if (amount < 20 || amount > 75000) return json({ success: false, message: "Montan an pa bon." }, 400);

    const id = newId();
    const { error } = await admin.from("orders").insert({ id, parent_id, course_id, plan, total, amount, promo, name, whatsapp, email, method });
    if (error) throw error;

    const body: Record<string, unknown> = {
      amount, currency: "HTG", payment_method: method,
      customer_name: name, customer_email: email, customer_phone: whatsapp,
      description: `Lorens School ${id} — ${course_id}`.slice(0, 140),
      reference: id, metadata: { order_id: id, site: "lorens-school" },
    };
    if (SEND_RETURN_URL) body.return_url = `${SITE_URL}?lekol_order=${id}`;
    let p;
    try { p = await createTranzakPayment(body); }
    catch (e) {
      console.log("LEKOL_TRANZAK_CREATE_FAILED", id, (e as Error).message);
      await admin.from("orders").update({ status: "Anile" }).eq("id", id);
      return json({ success: false, message: "Peman an pa ka kòmanse. Eseye ankò nan yon ti moman." });
    }
    if (!p.paymentUrl) {
      await admin.from("orders").update({ status: "Anile" }).eq("id", id);
      return json({ success: false, message: "Peman an pa ka kòmanse. Eseye ankò nan yon ti moman." });
    }
    await admin.from("orders").update({ tranzak_tx_id: p.id || id }).eq("id", id);
    return json({ success: true, order_id: id, amount, redirectUrl: p.paymentUrl });
  } catch (e) {
    console.log("lekol-pay-create error:", (e as Error).message);
    return json({ success: false, message: "Gen yon pwoblèm. Eseye ankò." }, 500);
  }
});
