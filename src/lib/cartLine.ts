import { cartRuleFrom, freeShippingFrom } from "@/lib/freeShippingBadge";
import type { CartLineItem, CatalogPrice, CatalogProduct, CatalogVariant } from "@/types";

/**
 * The cart snapshot for adding `quantity` of a product: display prices only (the
 * server re-prices everything at checkout) plus the photo for the cart thumbnail.
 */
export function cartLineFor(
  product: CatalogProduct,
  variant: CatalogVariant,
  price: CatalogPrice,
  opts: { quantity: number; isLoggedIn: boolean; saleLive: boolean; category?: string | null },
): CartLineItem {
  return {
    variant_id: variant.id,
    quantity: opts.quantity,
    product_name: product.name,
    // The colour chosen, so the cart row can say which one without a lookup.
    color_name: variant.color_name ?? null,
    image_url: product.image_url,
    price: (variant.list_price ?? price).price_incl_tax,
    segment_price: opts.isLoggedIn || opts.saleLive ? price.price_incl_tax : null,
    // For the analytics events (lib/gaEvents), which the cart line carries to checkout.
    sku: variant.sku,
    brand: product.brand,
    category: opts.category ?? null,
    // The product's own rules, for the visitor's estimate (lib/cartRules); the
    // cart page refreshes them from GET /products/cart-lines.
    product_id: product.id,
    ships_free_from: freeShippingFrom(product, opts.saleLive),
    cart_rule_from: cartRuleFrom(product, opts.saleLive),
    volume_discount: (opts.saleLive ? product.opp_has_volume_discount : product.has_volume_discount) ?? true,
  };
}
