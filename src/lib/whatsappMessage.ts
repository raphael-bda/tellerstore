import type { Product } from "./supabase";

const formatPrice = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function createWhatsappCatalogMessage(
  products: Product[],
  title: string,
  paymentNote: string,
) {
  const availableProducts = products.filter(
    (product) => product.status === "available" && product.quantity > 0,
  );
  const lines = [`*${title.trim() || "CATÁLOGO"}*`];

  if (paymentNote.trim()) lines.push(paymentNote.trim());
  lines.push("");

  for (const product of availableProducts) {
    lines.push(`*${product.name}*`, `_${product.category}_`);
    if (product.description.trim()) lines.push(product.description.trim());

    const details = Object.entries(product.details ?? {}).map(
      ([label, value]) => `${label}: ${value}`,
    );
    if (details.length) lines.push(details.join(" | "));

    if (product.on_sale && typeof product.original_price === "number") {
      lines.push(
        `De ${formatPrice(product.original_price)} por *${formatPrice(product.price)}*`,
      );
    } else {
      lines.push(`*${formatPrice(product.price)}*`);
    }
    lines.push("");
  }

  if (!availableProducts.length) {
    lines.push("Sem produtos disponíveis no momento.");
  }

  return lines.join("\n").trim();
}