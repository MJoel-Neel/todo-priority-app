// @vitest-environment node
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "../config/siteFiles";

describe("politique de sécurité du contenu", () => {
  it("n'autorise aucun script en ligne ni externe", () => {
    expect(contentSecurityPolicy("")).toContain("script-src 'self';");
    expect(contentSecurityPolicy("")).toContain("connect-src 'self';");
  });
  it("ajoute uniquement l'origine de collecte d'erreurs configurée", () => {
    expect(contentSecurityPolicy("https://logs.example.com/collect?k=1")).toContain(
      "connect-src 'self' https://logs.example.com;",
    );
  });
});
