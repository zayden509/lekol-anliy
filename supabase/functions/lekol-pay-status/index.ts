// Tcheke yon peman: relit li dirèkteman kay Tranzak (estati + montan) anvan li make l "Peye".
// Sit la rele l chak kèk segonn pandan etidyan an ap peye; cron.sql ka rele l tou.
import { createClient } from "npm:@supabase/supabase-js@2";
import { getTranzakPaymentByReference, OK, KO, REF_RE, cors, json } from "../_shared/tranzak.ts";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { order_id } = await req.json().catch(() => ({}));
    const id = String(order_id || "");
    if (!REF_RE.test(id)) return json({ success: false, message: "Nimewo kòmand lan pa bon." }, 400);
    const { data: o } = await admin.from("orders").select("*").eq("id", id).maybeSingle();
    if (!o) return json({ success: false, message: "Kòmand lan pa egziste." }, 404);
    const out = (x: any) => json({ success: true, order_id: x.id, status: x.status, amount: x.amount, total: x.total, course_id: x.course_id, plan: x.plan, parent_id: x.parent_id, paid_at: x.paid_at });
    if (o.status !== "En atant") return out(o);

    let p;
    try { p = await getTranzakPaymentByReference(id); }
    catch (e) { console.log("LEKOL_STATUS_LOOKUP", id, (e as Error).message); return out(o); }

    if (OK.includes(p.status)) {
      if (p.currency !== "HTG" || !(p.amount + 0.01 >= o.amount)) {
        console.log("LEKOL_AMOUNT_MISMATCH", id, o.amount, p.amount, p.currency);
        return out(o);
      }
      const { data: u } = await admin.from("orders")
        .update({ status: "Peye", paid: o.amount, paid_at: new Date().toISOString(), tranzak_tx_id: p.id || o.tranzak_tx_id })
        .eq("id", id).eq("status", "En atant").select().maybeSingle();
      console.log("LEKOL_PAID", id, o.amount);
      return out(u || o);
    }
    if (KO.includes(p.status)) {
      const { data: u } = await admin.from("orders").update({ status: "Anile" }).eq("id", id).eq("status", "En atant").select().maybeSingle();
      return out(u || o);
    }
    return out(o);
  } catch (e) {
    console.log("lekol-pay-status error:", (e as Error).message);
    return json({ success: false, message: "Nou pa ka tcheke peman an kounye a." }, 500);
  }
});
