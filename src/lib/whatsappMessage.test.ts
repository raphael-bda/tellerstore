import { describe, expect, it } from "vitest";
import type { Product } from "./supabase";
import { createWhatsappCatalogMessage } from "./whatsappMessage";

const product = (overrides: Partial<Product> = {}): Product => ({
  id: "product-1",
  name: "SH Rhyperior",
  category: "Pokémon Shiny",
  image_url: "",
  description: "",
  price: 530,
  original_price: 600,
  quantity: 1,
  status: "available",
  published_at: "2026-12-01T00:00:00.000Z",
  featured: false,
  on_sale: true,
  details: {
    Sexo: "Macho",
    Pokébola: "Master Ball",
    Nível: "100",
    Natureza: "Hasty",
  },
  ...overrides,
});

describe("createWhatsappCatalogMessage", () => {
  it("formata título, pagamento, produto, categoria, detalhes e preço promocional", () => {
    const message = createWhatsappCatalogMessage(
      [product()],
      "PROMOÇÕES DEZEMBRO",
      "Aceito pagamentos via Pix e Cartão de Crédito!",
    );

    expect(message).toContain("*PROMOÇÕES DEZEMBRO*");
    expect(message).toContain("Aceito pagamentos via Pix e Cartão de Crédito!");
    expect(message).toContain("*SH Rhyperior*");
    expect(message).toContain("_Pokémon Shiny_");
    expect(message).toContain("Pokébola: Master Ball | Nível: 100 | Natureza: Hasty");
    expect(message).toContain("De R$ 600,00 por *R$ 530,00*");
  });

  it("inclui somente anúncios disponíveis com estoque e lida com catálogo vazio", () => {
    const unavailable = product({ id: "reserved", status: "reserved" });
    const sold = product({ id: "sold", status: "sold" });
    const empty = product({ id: "empty", quantity: 0 });
    const available = product();

    const message = createWhatsappCatalogMessage(
      [unavailable, sold, empty, available],
      "", "",
    );

    expect(message).toContain("*CATÁLOGO*");
    expect(message).toContain("*SH Rhyperior*");
    expect(message).not.toContain("*reserved*");
    expect(message).not.toContain("*sold*");
    expect(message).not.toContain("*empty*");

    expect(
      createWhatsappCatalogMessage([unavailable, sold, empty], "", ""),
    ).toContain("Sem produtos disponíveis no momento.");
  });
});