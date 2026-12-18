import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/server-auth";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!url || !serviceKey || !stripeKey) return Response.json({ error: "Billing is not configured" }, { status: 503 });
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.from("profiles").select("stripe_subscription_id").eq("id", user.id).single();
    if (error) throw error;
    if (!data?.stripe_subscription_id) return Response.json({ error: "No subscription" }, { status: 404 });
    const stripe = new Stripe(stripeKey);
    await stripe.subscriptions.cancel(data.stripe_subscription_id);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Subscription cancellation failed", error);
    return Response.json({ error: "Unable to cancel subscription" }, { status: 500 });
  }
}
