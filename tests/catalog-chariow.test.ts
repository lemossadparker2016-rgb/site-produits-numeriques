import { describe, expect, it } from "vitest";
import {
  getAllowedChariowDomains,
  getEnabledChariowCurrencies,
  validateChariowPaymentUrl,
} from "@/lib/chariow/links";
import { renderSafeMarkdown } from "@/lib/seo/markdown";
import { createDefaultProducts } from "@/lib/storage/defaults";
import {
  formatMinorPrice,
  validateProductRuntime,
} from "@/lib/validation/schemas";

describe("Catalogue, Devises ISO 4217, Chariow & Markdown V1.9", () => {
  it("formate les prix en unités mineures selon l'exposant ISO 4217", () => {
    expect(formatMinorPrice(1999, "EUR")).toMatch(/19,99/);
    expect(formatMinorPrice(10000, "XOF")).toMatch(/10[\s\u202f\u00a0]000/);
    expect(formatMinorPrice(15500, "TND")).toMatch(/15,500/);
  });

  it("valide ENABLED_CHARIOW_CURRENCIES et CHARIOW_ALLOWED_DOMAINS sans placeholder", () => {
    expect(getEnabledChariowCurrencies(undefined)).toEqual({
      currencies: ["EUR"],
      explicitlyConfigured: false,
    });
    expect(getEnabledChariowCurrencies("EUR, XOF")).toEqual({
      currencies: ["EUR", "XOF"],
      explicitlyConfigured: true,
    });
    expect(() => getEnabledChariowCurrencies("ZZZ")).toThrow();

    expect(
      getAllowedChariowDomains("REPLACE_WITH_VERIFIED_CHARIOW_DOMAINS"),
    ).toEqual([]);
    expect(getAllowedChariowDomains("chariow.com, pay.chariow.com")).toEqual([
      "chariow.com",
      "pay.chariow.com",
    ]);
  });

  it("n'autorise les liens Chariow qu'en HTTPS sur domaines autorisés", () => {
    const allowed = ["pay.chariow.com"];
    expect(
      validateChariowPaymentUrl("https://pay.chariow.com/p/123", allowed).ok,
    ).toBe(true);
    expect(
      validateChariowPaymentUrl("http://pay.chariow.com/p/123", allowed).ok,
    ).toBe(false);
    expect(validateChariowPaymentUrl("javascript:alert(1)", allowed).ok).toBe(
      false,
    );
    expect(
      validateChariowPaymentUrl("https://evil.example/pay", allowed).ok,
    ).toBe(false);
    expect(
      validateChariowPaymentUrl("https://pay.chariow.com/p/123", []).ok,
    ).toBe(false);
  });

  it("autorise un brouillon sans lien Chariow mais bloque la publication sans lien valide", () => {
    const [draftProd] = createDefaultProducts();
    expect(
      validateProductRuntime(draftProd, {
        enabledCurrencies: ["EUR"],
        allowedDomains: ["pay.chariow.com"],
      }).ok,
    ).toBe(true);

    const publishedWithoutLink = { ...draftProd, status: "published" as const };
    expect(
      validateProductRuntime(publishedWithoutLink, {
        enabledCurrencies: ["EUR"],
        allowedDomains: ["pay.chariow.com"],
      }).ok,
    ).toBe(false);

    const publishedValid = {
      ...draftProd,
      status: "published" as const,
      chariowPaymentUrl: "https://pay.chariow.com/item-1",
    };
    expect(
      validateProductRuntime(publishedValid, {
        enabledCurrencies: ["EUR"],
        allowedDomains: ["pay.chariow.com"],
      }).ok,
    ).toBe(true);
  });

  it("assainit le Markdown contre les injections XSS", () => {
    const html = renderSafeMarkdown(
      "Texte <script>alert(1)</script> [Lien](https://chariow.com) [Bad](javascript:alert(1)) <img src=x onerror=alert(1)>",
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
