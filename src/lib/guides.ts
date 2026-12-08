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
} as const;
