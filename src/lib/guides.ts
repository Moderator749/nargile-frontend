/** /rehber: where the buying guides live, and the words around them. */
export const GUIDES_HREF = "/rehber";
export const guideHref = (slug: string) => `${GUIDES_HREF}/${slug}`;

export const GUIDE_COPY = {
  listTitle: "Satın Alma Rehberleri",
  listMetaTitle: "Nargile Satın Alma Rehberleri: Takım, Kömür ve Model Karşılaştırmaları",
  listDescription:
    "Nargile takımı, kömür ve Oduman modelleri için malzeme, ölçü ve uyumluluk karşılaştırmaları; güncel fiyat ve stokla ürün seçimi rehberleri.",
  listIntro:
    "Malzeme, ölçü ve bağlantı tiplerini karşılaştıran rehberler. Her rehberdeki ürün kartları güncel fiyat ve stok bilgisiyle gösterilir.",
  crumb: "Rehber",
  read: "Rehberi oku",
  shopAll: (name: string) => `Tüm ${name} Modellerini İncele`,
  compareTitle: "Güncel Fiyat ve Stok Karşılaştırması",
  compareCols: { product: "Ürün", brand: "Marka", price: "Fiyat (KDV dahil)", stock: "Stok" },
  inStock: "Stokta",
  soldOut: "Tükendi",
  productsTitle: "Rehberdeki Ürünler",
  faqTitle: "Sık Sorulan Sorular",
  updated: "Güncellendi",
  footerLink: "Satın Alma Rehberleri",
  /** Before the guide's title, at the foot of a category it is written for. */
  categoryLead: "Satın alma rehberi:",
} as const;

/**
 * Categories a guide is written for besides its own target category (the
 * guide's target_category_slug, set in the panel, always counts): the steel
 * and Russian sets are chosen with the same guide as every set.
 */
const GUIDE_ALSO_FOR: Record<string, string> = {
  "celik-takimlar": "en-iyi-nargile-takimi-nasil-secilir",
  "rus-takimlar": "en-iyi-nargile-takimi-nasil-secilir",
};

/** The published guide a category's page links to, if any: its target's own first. */
export function guideForCategory<G extends { slug: string; target_category_slug: string | null }>(
  slug: string,
  guides: readonly G[],
): G | undefined {
  return guides.find((g) => g.target_category_slug === slug) ?? guides.find((g) => g.slug === GUIDE_ALSO_FOR[slug]);
}
