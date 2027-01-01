/**
 * Single toggle controlling whether paid pricing tiers (Pro / Agency) are shown
 * across the marketing site and workspace UI.
 *
 * Keep unset or "false" while the platform is 100% Free Forever.
 * Set NEXT_PUBLIC_PAID_PLANS_ENABLED="true" to restore the paid plan layouts.
 */
export const PAID_PLANS_ENABLED =
  process.env.NEXT_PUBLIC_PAID_PLANS_ENABLED === "true";
