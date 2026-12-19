/**
 * Monetization-ready foundation for Flechazo IG PRO (one-time payment $1.99-$2.99 USD).
 * Compatible with Stripe Checkout or Lemon Squeezy without blocking the free MVP.
 */
export const PRO_PLAN = {
  priceUsd: Number(process.env.NEXT_PUBLIC_PRO_PRICE_USD ?? "2.49"),
  billingType: "one_time" as const,
  features: [
    "Retos personalizados ilimitados en tu buzón",
    "Fondos exclusivos adicionales para tarjetas 9:16",
    "Insignia verificada PRO en tu perfil público",
  ],
};

export function isBillingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
