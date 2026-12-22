// Kliyan Tranzak pou Lorens School (menm API ak Topsy Top Up).
// Kle a soti nan sekrè Supabase TRANZAK_API_KEY, li pa janm nan sit la.
const BASE = "https://api.tranzak.co/api/gateway/v1";
const API_KEY = Deno.env.get("TRANZAK_API_KEY") || "";

function headers() {
  if (!API_KEY) throw new Error("TRANZAK_API_KEY manquant");
  return { "X-API-Key": API_KEY, "Content-Type": "application/json", Accept: "application/json" };
}
function unwrap(j: any) {
  const p = j?.data?.payment ?? j?.data ?? j?.payment ?? j ?? {};
  return {
    raw: p,
    id: String(p.transaction_id ?? p.id ?? p.payment_id ?? ""),
    reference: String(p.reference ?? ""),
    status: String(p.status ?? p.state ?? "").toLowerCase(),
    amount: Number(p.amount ?? p.total ?? NaN),
    currency: String(p.currency ?? "HTG").toUpperCase(),
    paymentUrl: String(p.payment_url ?? j?.payment_url ?? p.checkout_url ?? p.url ?? ""),
  };
}
async function call(path: string, init: RequestInit) {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: headers() });
  const text = await res.text();
  let j: any = {};
  try { j = JSON.parse(text); } catch { /* ignore */ }
  if (!res.ok) throw new Error(`Tranzak ${res.status}: ${(j?.message || j?.error || text).toString().slice(0, 300)}`);
  return unwrap(j);
}
export const createTranzakPayment = (body: Record<string, unknown>) => call("/payments", { method: "POST", body: JSON.stringify(body) });
export const getTranzakPaymentByReference = (ref: string) => call(`/payments/reference/${encodeURIComponent(ref)}`, { method: "GET" });

export const OK = ["success", "successful", "succeeded", "completed", "complete", "paid", "approved"];
export const KO = ["failed", "failure", "cancelled", "canceled", "expired", "declined", "rejected"];

export const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
export const REF_RE = /^LS-[A-Z0-9]{8}$/;
