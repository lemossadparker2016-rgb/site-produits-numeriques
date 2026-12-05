import {
  ISO_4217_EXPONENTS,
  type Iso4217CurrencyCode,
} from "@/lib/types/catalog";
import type { ChariowConfigStatus } from "./types";

const HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function getEnabledChariowCurrencies(raw?: string): {
  currencies: Iso4217CurrencyCode[];
  explicitlyConfigured: boolean;
} {
  const source = raw ?? process.env.ENABLED_CHARIOW_CURRENCIES;
  if (!source || !source.trim()) {
    return {
      currencies: ["EUR"],
      explicitlyConfigured: false,
    };
  }

  const parsed: Iso4217CurrencyCode[] = [];
  for (const part of source.split(",")) {
    const code = part.trim().toUpperCase();
    if (!code) continue;
    if (!Object.prototype.hasOwnProperty.call(ISO_4217_EXPONENTS, code)) {
      throw new Error(
        `Code devise ISO 4217 non supporté dans ENABLED_CHARIOW_CURRENCIES : ${code}`,
      );
    }
    const typedCode = code as Iso4217CurrencyCode;
    if (!parsed.includes(typedCode)) {
      parsed.push(typedCode);
    }
  }

  if (parsed.length === 0) {
    return {
      currencies: ["EUR"],
      explicitlyConfigured: false,
    };
  }

  return {
    currencies: parsed,
    explicitlyConfigured: true,
  };
}

export function getAllowedChariowDomains(raw?: string): string[] {
  const source = raw ?? process.env.CHARIOW_ALLOWED_DOMAINS;
  if (!source || !source.trim()) {
    return [];
  }

  const domains: string[] = [];
  for (const part of source.split(",")) {
    const candidate = part.trim().toLowerCase();
    if (!candidate || /^replace_with_/i.test(candidate)) {
      continue;
    }
    if (!HOSTNAME_REGEX.test(candidate)) {
      continue;
    }
    if (!domains.includes(candidate)) {
      domains.push(candidate);
    }
  }
  return domains;
}

export function getChariowConfigStatus(env?: {
  ENABLED_CHARIOW_CURRENCIES?: string;
  CHARIOW_ALLOWED_DOMAINS?: string;
}): ChariowConfigStatus {
  const currencyResult = getEnabledChariowCurrencies(
    env?.ENABLED_CHARIOW_CURRENCIES,
  );
  const allowedDomains = getAllowedChariowDomains(env?.CHARIOW_ALLOWED_DOMAINS);
  return {
    tier: "tier-1-payment-links",
    currencies: currencyResult.currencies,
    currenciesExplicitlyConfigured: currencyResult.explicitlyConfigured,
    allowedDomains,
    domainsExplicitlyConfigured: allowedDomains.length > 0,
    tier2Enabled: false,
  };
}

export function isAllowedChariowHostname(
  hostname: string,
  allowedDomains: readonly string[],
): boolean {
  const normalizedHost = hostname.trim().toLowerCase();
  return allowedDomains.some((domain) => {
    const normalizedDomain = domain.trim().toLowerCase();
    return (
      normalizedHost === normalizedDomain ||
      normalizedHost.endsWith(`.${normalizedDomain}`)
    );
  });
}

export function validateChariowPaymentUrl(
  rawUrl: string,
  allowedDomains?: readonly string[],
): { ok: true; normalizedUrl: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "L'URL de paiement Chariow est vide." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "L'URL de paiement Chariow est mal formée." };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "L'URL de paiement Chariow doit utiliser le protocole HTTPS.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error:
        "L'URL de paiement Chariow ne doit contenir ni identifiant ni mot de passe.",
    };
  }

  const domains = allowedDomains ?? getAllowedChariowDomains();
  if (domains.length === 0) {
    return {
      ok: false,
      error:
        "Aucun domaine officiel Chariow n'est encore configuré (CHARIOW_ALLOWED_DOMAINS).",
    };
  }

  if (!isAllowedChariowHostname(parsed.hostname, domains)) {
    return {
      ok: false,
      error: `Le domaine "${parsed.hostname}" n'appartient pas à CHARIOW_ALLOWED_DOMAINS (${domains.join(", ")}).`,
    };
  }

  return { ok: true, normalizedUrl: parsed.toString() };
}
