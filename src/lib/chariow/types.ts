import type { Iso4217CurrencyCode } from "@/lib/types/catalog";

export interface ChariowConfigStatus {
  tier: "tier-1-payment-links";
  currencies: Iso4217CurrencyCode[];
  currenciesExplicitlyConfigured: boolean;
  allowedDomains: string[];
  domainsExplicitlyConfigured: boolean;
  tier2Enabled: false;
}

/**
 * Contrats préparatoires pour un éventuel Palier 2 Chariow (API v1 + Pulses HMAC-SHA256).
 * Strictement inactifs en V1.
 */
export interface ChariowPulseHeaders {
  "x-chariow-signature": string;
  "x-pulse-delivery-id": string;
}

export interface ChariowPulseEvent {
  id: string;
  event: string;
  createdAt: string;
  data: Record<string, unknown>;
}
