import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}

function buildConfig(): Stripe.StripeConfig {
  const config: Stripe.StripeConfig = { apiVersion: "2026-02-25.clover" };
  const mockUrl = process.env.STRIPE_MOCK_URL;
  if (mockUrl) {
    const url = new URL(mockUrl);
    config.host = url.hostname;
    config.port = parseInt(url.port || (url.protocol === "https:" ? "443" : "80"));
    config.protocol = url.protocol.replace(":", "") as "http" | "https";
  }
  return config;
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, buildConfig());
