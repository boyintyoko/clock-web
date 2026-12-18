import Stripe from "stripe";
import { requireUser } from "@/lib/server-auth";

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const key = process.env.STRIPE_SECRET_KEY;
    const allowedPrice = process.env.STRIPE_PRICE_PREMIUM_PLUS;
    const origin = process.env.NEXT_PUBLIC_URL;
    if (!key || !allowedPrice || !origin) return Response.json({ error: "Payment is not configured" }, { status: 503 });
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: allowedPrice, quantity: 1 }],
      success_url: new URL("/success?session_id={CHECKOUT_SESSION_ID}", origin).toString(),
      cancel_url: new URL("/cancel", origin).toString(),
      client_reference_id: user.id,
      metadata: { userId: user.id },
    });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Checkout creation failed", error);
    return Response.json({ error: "Unable to start checkout" }, { status: 500 });
  }
}
