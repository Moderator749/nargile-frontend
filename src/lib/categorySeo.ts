/**
 * A category's own <title> and meta description on its Turkish page, written
 * for the searches it is found by (Search Console, 2026-11): the generated
 * "<Ad> Modelleri ve Fiyatları" title and the intro's first paragraph serve
 * every other category, and the English and Arabic pages of these — except
 * the few in CATEGORY_SEO_INTL, which have their own for that language.
 *
 * The shop's promises used here are the ones it stands behind (2026-11-30):
 * peşin fiyatına 3 taksit (the shop pays the card's interest), same-day
 * dispatch for orders by 16:00 on weekdays (Saturday 12:00), orijinal ürün,
 * havale %5. Never "Türkiye distribütörü" for Oduman.
 *
 * `absolute`: the title already names the shop, so " | Nargile Malzemesi" is
 * not added; otherwise lib/seo adds it where it fits in 60 characters.
 *
 * The free-shipping figure is the panel's threshold today (3.000 TL): change
 * it here too if the panel's changes.
 */
// Type only (erased), so `npm test` reads this module without the "@/" alias.
import type { Locale } from "@/lib/i18n/config";

export interface CategorySeo {
  title: string;
  description: string;
  absolute?: boolean;
  /**
   * The page's <h1> where it should say more than the category's name (which
   * stays the menu's, the trail's and "<Ad> Hakkında"'s word for it).
   */
  h1?: string;
}

/**
 * Turhan's subcategories of /komurler (2026-11-30), in all three languages:
 * the brand ones ("one nation kömür", "bucoco nargile kömürü") and the cube
 * sizes, which shoppers search as "27 er nargile kömürü" / "27er kömür"
 * (Search Console, 90 days). No free-shipping line: the coal rule.
 */
const KOMUR_ALT: Record<Locale, Record<string, CategorySeo>> = {
  tr: {
    "black-cocos-nargile-komuru": {
      title: "Black Coco's Nargile Kömürü Fiyatları | 26'er ve 27'er",
      description:
        "Orijinal Black Coco's hindistan cevizi nargile kömürü: 26'er ve 27'er küp, 1 kg kutu ve 20 kg koli. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Black Coco's Nargile Kömürü",
    },
    "venookah-nargile-komuru": {
      title: "Venookah Nargile Kömürü Fiyatları | 26'er, 27'er, 28'er",
      description:
        "Orijinal Venookah hindistan cevizi nargile kömürü: 26'er, 27'er, 28'er küp ve 27'er Circles; 500 gr'dan 20 kg koliye. Havale %5 indirim, aynı gün kargo.",
      h1: "Venookah Nargile Kömürü",
    },
    "one-nation-nargile-komuru": {
      title: "One Nation Nargile Kömürü Fiyatları | 26'er, 27'er, 28'er",
      description:
        "Orijinal One Nation hindistan cevizi nargile kömürü: 26'er, 27'er ve 28'er küp, 1 kg kutu ve 20 kg koli. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "One Nation Nargile Kömürü",
    },
    "coco-pearls-nargile-komuru": {
      title: "Coco Pearls Nargile Kömürü Fiyatları | 26'er, 27'er, 28'er",
      description:
        "Orijinal Coco Pearls hindistan cevizi nargile kömürü: 26'er, 27'er ve 28'er küp, 1 kg kutu ve 20 kg koli. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Coco Pearls Nargile Kömürü",
    },
    "bucoco-nargile-komuru": {
      title: "BuCoco Nargile Kömürü Fiyatları | 26'er ve 27'er Küp",
      description:
        "Orijinal BuCoco hindistan cevizi nargile kömürü: 26'er ve 27'er küp, 1 kg kutu ve 20 kg koli. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "BuCoco Nargile Kömürü",
    },
    "25-er-nargile-komuru": {
      title: "25'er Nargile Kömürü Fiyatları (25 mm Küp) | 1 Kg, 20 Kg",
      description:
        "25 mm küp nargile kömürü: Coco Nero ve MYT, 1 kg kutu ve 20 kg koli. Orijinal ürün güvencesi, havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "25'er Nargile Kömürü (25 mm Küp)",
    },
    "26-er-nargile-komuru": {
      title: "26'er Nargile Kömürü Fiyatları (26 mm Küp) | 1 Kg, 20 Kg",
      description:
        "26 mm küp hindistan cevizi nargile kömürü: One Nation, Black Coco's, Venookah, Coco Pearls, BuCoco, SultanCoco; 1 kg ve 20 kg. Havale %5 indirim.",
      h1: "26'er Nargile Kömürü (26 mm Küp)",
    },
    "27-er-nargile-komuru": {
      title: "27'er Nargile Kömürü Fiyatları (27 mm Küp) | 500 Gr–20 Kg",
      description:
        "27 mm küp hindistan cevizi nargile kömürü: One Nation, Venookah, Black Coco's, BuCoco, Coco Pearls, Adya Coco's; 500 gr'dan 20 kg'a. Havale %5 indirim.",
      h1: "27'er Nargile Kömürü (27 mm Küp)",
    },
    "28-er-nargile-komuru": {
      title: "28'er Nargile Kömürü Fiyatları (28 mm Küp) | 1 Kg, 20 Kg",
      description:
        "28 mm küp hindistan cevizi nargile kömürü: One Nation, Venookah ve Coco Pearls; 1 kg kutu ve 20 kg koli. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "28'er Nargile Kömürü (28 mm Küp)",
    },
    "yarim-ay-nargile-komuru": {
      title: "Yarım Ay Nargile Kömürü Fiyatları | Hilal Kesim Kömür",
      description:
        "Yarım ay (hilal) kesim hindistan cevizi nargile kömürü. Orijinal ürün güvencesi, havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Yarım Ay Nargile Kömürü",
    },
  },
  en: {
    "black-cocos-nargile-komuru": {
      title: "Black Coco's Hookah Charcoal Prices | 26 mm & 27 mm Cubes",
      description:
        "Original Black Coco's coconut hookah charcoal in 26 and 27 mm cubes, 1 kg boxes and 20 kg cases. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "venookah-nargile-komuru": {
      title: "Venookah Hookah Charcoal Prices | 26, 27 & 28 mm Cubes",
      description:
        "Original Venookah coconut hookah charcoal: 26, 27 and 28 mm cubes plus 27 mm Circles, from 500 g packs to 20 kg cases. 5% off by bank transfer.",
    },
    "one-nation-nargile-komuru": {
      title: "One Nation Hookah Charcoal Prices | 26, 27 & 28 mm Cubes",
      description:
        "Original One Nation coconut hookah charcoal in 26, 27 and 28 mm cubes, 1 kg boxes and 20 kg cases. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "coco-pearls-nargile-komuru": {
      title: "Coco Pearls Hookah Charcoal Prices | 26, 27 & 28 mm Cubes",
      description:
        "Original Coco Pearls coconut hookah charcoal in 26, 27 and 28 mm cubes, 1 kg boxes and 20 kg cases. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "bucoco-nargile-komuru": {
      title: "BuCoco Hookah Charcoal Prices | 26 mm & 27 mm Cubes",
      description:
        "Original BuCoco coconut hookah charcoal in 26 and 27 mm cubes, 1 kg boxes and 20 kg cases. 5% off by bank transfer, same-day dispatch by 16:00 (Mon–Fri).",
    },
    "25-er-nargile-komuru": {
      title: "25 mm Hookah Charcoal Cubes: Prices | 1 kg & 20 kg",
      description:
        "25 mm hookah charcoal cubes from Coco Nero and MYT, in 1 kg boxes and 20 kg cases. Original products, 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "26-er-nargile-komuru": {
      title: "26 mm Hookah Charcoal Cubes: Prices | 1 kg & 20 kg",
      description:
        "26 mm coconut hookah charcoal cubes: One Nation, Black Coco's, Venookah, Coco Pearls, BuCoco, SultanCoco; 1 kg boxes and 20 kg cases. 5% off by transfer.",
    },
    "27-er-nargile-komuru": {
      title: "27 mm Hookah Charcoal Cubes: Prices | 500 g to 20 kg",
      description:
        "27 mm coconut hookah charcoal cubes: One Nation, Venookah, Black Coco's, BuCoco, Coco Pearls, Adya Coco's; from 500 g packs to 20 kg cases. 5% off by transfer.",
    },
    "28-er-nargile-komuru": {
      title: "28 mm Hookah Charcoal Cubes: Prices | 1 kg & 20 kg",
      description:
        "28 mm coconut hookah charcoal cubes from One Nation, Venookah and Coco Pearls, in 1 kg boxes and 20 kg cases. 5% off by bank transfer, same-day dispatch.",
    },
    "yarim-ay-nargile-komuru": {
      title: "Half Moon Hookah Charcoal: Prices | Coconut Shisha Coal",
      description:
        "Half-moon cut coconut hookah charcoal. Original products, 5% off by bank transfer, same-day dispatch on orders placed by 16:00 (Mon–Fri).",
    },
  },
  ar: {
    "black-cocos-nargile-komuru": {
      title: "فحم أركيلة Black Coco's | مكعبات 26 و27 ملم والأسعار",
      description:
        "فحم أركيلة Black Coco's الأصلي من جوز الهند بمكعبات 26 و27 ملم، علبة 1 كغ وكرتونة 20 كغ. خصم 5% للتحويل البنكي، وشحن في نفس اليوم للطلبات قبل 16:00.",
    },
    "venookah-nargile-komuru": {
      title: "فحم أركيلة Venookah | مكعبات 26 و27 و28 ملم والأسعار",
      description:
        "فحم أركيلة Venookah الأصلي من جوز الهند: مكعبات 26 و27 و28 ملم وCircles مقاس 27، من 500 غ إلى كرتونة 20 كغ. خصم 5% للتحويل البنكي.",
    },
    "one-nation-nargile-komuru": {
      title: "فحم أركيلة One Nation | مكعبات 26 و27 و28 ملم والأسعار",
      description:
        "فحم أركيلة One Nation الأصلي من جوز الهند بمكعبات 26 و27 و28 ملم، علبة 1 كغ وكرتونة 20 كغ. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "coco-pearls-nargile-komuru": {
      title: "فحم أركيلة Coco Pearls | مكعبات 26 و27 و28 ملم والأسعار",
      description:
        "فحم أركيلة Coco Pearls الأصلي من جوز الهند بمكعبات 26 و27 و28 ملم، علبة 1 كغ وكرتونة 20 كغ. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "bucoco-nargile-komuru": {
      title: "فحم أركيلة BuCoco | مكعبات 26 و27 ملم والأسعار",
      description:
        "فحم أركيلة BuCoco الأصلي من جوز الهند بمكعبات 26 و27 ملم، علبة 1 كغ وكرتونة 20 كغ. خصم 5% للتحويل البنكي، وشحن في نفس اليوم للطلبات قبل 16:00.",
    },
    "25-er-nargile-komuru": {
      title: "فحم أركيلة مكعبات 25 ملم | 1 كغ و20 كغ والأسعار",
      description:
        "فحم أركيلة بمكعبات 25 ملم من Coco Nero وMYT، علبة 1 كغ وكرتونة 20 كغ. منتجات أصلية، خصم 5% للتحويل البنكي، وشحن في نفس اليوم للطلبات قبل 16:00.",
    },
    "26-er-nargile-komuru": {
      title: "فحم أركيلة مكعبات 26 ملم | 1 كغ و20 كغ والأسعار",
      description:
        "فحم أركيلة من جوز الهند بمكعبات 26 ملم: One Nation وBlack Coco's وVenookah وCoco Pearls وBuCoco وSultanCoco، علبة 1 كغ وكرتونة 20 كغ.",
    },
    "27-er-nargile-komuru": {
      title: "فحم أركيلة مكعبات 27 ملم | من 500 غ إلى 20 كغ والأسعار",
      description:
        "فحم أركيلة من جوز الهند بمكعبات 27 ملم: One Nation وVenookah وBlack Coco's وBuCoco وCoco Pearls وAdya Coco's، من 500 غ إلى كرتونة 20 كغ.",
    },
    "28-er-nargile-komuru": {
      title: "فحم أركيلة مكعبات 28 ملم | 1 كغ و20 كغ والأسعار",
      description:
        "فحم أركيلة من جوز الهند بمكعبات 28 ملم من One Nation وVenookah وCoco Pearls، علبة 1 كغ وكرتونة 20 كغ. خصم 5% للتحويل البنكي، وشحن في نفس اليوم.",
    },
    "yarim-ay-nargile-komuru": {
      title: "فحم أركيلة نصف قمر (هلال) من جوز الهند | الأسعار",
      description:
        "فحم أركيلة من جوز الهند بقطع نصف قمر (هلال). منتجات أصلية، خصم 5% للتحويل البنكي، وشحن في نفس اليوم للطلبات قبل 16:00.",
    },
  },
};

/**
 * The subcategories of /luleler (2026-12-01), in all three languages: the four
 * bowl types ("phunnel lüle", "killer lüle", yerli, cam/silikon) and the brands
 * with three or more published bowls. No free-shipping line; "orijinal" is not
 * said of the Quasar shelf, which also lists replicas.
 */
const LULE_ALT: Record<Locale, Record<string, CategorySeo>> = {
  tr: {
    "yerli-nargile-lulesi": {
      title: "Yerli Nargile Lülesi Fiyatları | Toprak, Kil ve Seramik",
      description:
        "Yerli toprak, kil ve seramik nargile lüleleri: klasik, phunnel ve killer; erkek ve dişi. Orijinal ürün. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Yerli Lüle: Toprak, Kil ve Seramik Nargile Lüleleri",
    },
    "cam-silikon-nargile-lulesi": {
      title: "Cam ve Silikon Nargile Lülesi Fiyatları | Samsaris, Quasar",
      description:
        "Cam hazneli ve silikon gövdeli nargile lüleleri: Samsaris, Caos, Quasar Raas ve yedek lüle camları. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Cam ve Silikon Nargile Lüleleri",
    },
    "phunnel-nargile-lulesi": {
      title: "Phunnel Lüle Fiyatları | Tek Delikli Nargile Lülesi",
      description:
        "Şerbeti haznede tutan tek delikli phunnel lüleler: Alpha Hookah, Oduman, Oblako, GT Terra ve toprak modeller. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Phunnel Lüle (Tek Delikli Nargile Lülesi)",
    },
    "killer-nargile-lulesi": {
      title: "Killer Lüle Fiyatları | Düz Tabanlı Çok Delikli Lüle",
      description:
        "Sert ve yoğun içim için düz tabanlı, çok delikli killer lüleler: Kong, Solaris, Alpha Strike, Werkbund, Kolos. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Killer Lüle (Düz Tabanlı, Çok Delikli Nargile Lülesi)",
    },
    "alpha-hookah-nargile-lulesi": {
      title: "Alpha Hookah Lüle Fiyatları | Race Phunnel, Strike, Turkish",
      description:
        "Orijinal Alpha Hookah nargile lüleleri: Race Phunnel PRO, Wave Phunnel, Strike Killer, Turkish Design, Leaf. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Alpha Hookah Nargile Lüleleri",
    },
    "oduman-nargile-lulesi": {
      title: "Oduman Lüle Fiyatları | Cappadocia, Retro, Basic Seramik",
      description:
        "Orijinal Oduman nargile lüleleri: Cappadocia, Retro Phunnel ve Killer, Basic seramik lüle, Carbo One seti. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Oduman Lüle Modelleri ve Fiyatları",
    },
    "kong-nargile-lulesi": {
      title: "Kong Lüle Fiyatları | Lava, Godzilla, King Kong Killer",
      description:
        "Orijinal Kong Bowl nargile lüleleri: Lava, Godzilla, Rampage, King Kong, Mummy killer ve Turkish modeller. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Kong Bowl Nargile Lüleleri",
    },
    "oblako-nargile-lulesi": {
      title: "Oblako Lüle Fiyatları | Mono, Doosha, Flow, Trio Line",
      description:
        "Orijinal Oblako nargile lüleleri: Mono, Doosha, Flow, Trio Line, Classic L ve Fungus Ovum sırlı modeller. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Oblako Nargile Lüleleri",
    },
    "werkbund-nargile-lulesi": {
      title: "Werkbund Lüle Fiyatları | WE, WZ, Evo, Külah, Bionic",
      description:
        "Orijinal Werkbund nargile lüleleri: WE, WE Gold, WZ, Evo, Wen, Külah ve W Bionic el işçiliği kil lüleler. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Werkbund Nargile Lüleleri",
    },
    "solaris-nargile-lulesi": {
      title: "Solaris Lüle Fiyatları | Kil, Sırlı, Dark Matter, Moon",
      description:
        "Orijinal Solaris nargile lüleleri: killer kil lüle, renkli sırlı modeller, Dark Matter ve Moon Edition. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Solaris Nargile Lüleleri",
    },
    "gt-terra-nargile-lulesi": {
      title: "GT Terra Lüle Fiyatları | Toprak, Sırlı, Phunnel, Killer",
      description:
        "GT Terra toprak nargile lüleleri: sırlı ve sırsız, phunnel ve killer, erkek ve dişi modeller. Orijinal ürün. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "GT Terra Nargile Lüleleri",
    },
    "quasar-nargile-lulesi": {
      title: "Quasar Lüle Fiyatları | Raas 2, Raas Mini, Lüle Camı",
      description:
        "Quasar nargile lüleleri: cam hazneli Raas 2, Raas 2 Black, Raas Mini, yedek lüle camı ve replikalar. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Quasar Lüle Modelleri ve Fiyatları",
    },
    "art-bowl-nargile-lulesi": {
      title: "Art Bowl Lüle Fiyatları | El Yapımı Kil, Phunnel, Killer",
      description:
        "Art Bowl el yapımı kil nargile lüleleri: killer kil lüle, XL model ve dark phunnel lüleler. Orijinal ürün. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Art Bowl Nargile Lüleleri",
    },
    "hype-nargile-lulesi": {
      title: "Hype Bowl Lüle Fiyatları | Beast, Barrel, Turkish, Palace",
      description:
        "Orijinal Hype Bowl nargile lüleleri: Beast, Barrel, Turkish ve Hookah Palace modelleri, özel kil karışımı. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Hype Bowl Nargile Lüleleri",
    },
    "kolos-nargile-lulesi": {
      title: "Kolos Lüle Fiyatları | Rikule, Harunta, Grown",
      description:
        "Orijinal Kolos nargile lüleleri: Rikule, Harunta, Turkkilainen, Lymista killer ve Grown phunnel kil lüleler. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Kolos Nargile Lüleleri",
    },
    "nfx-nargile-lulesi": {
      title: "NFX Lüle Fiyatları | Deluxe Toprak, Phunnel, Killer",
      description:
        "NFX nargile lüleleri: Deluxe toprak lüle, eskitme ahşap dekorlu phunnel, killer ve Turkish modeller. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "NFX Nargile Lüleleri",
    },
    "samsaris-nargile-lulesi": {
      title: "Samsaris Lüle Fiyatları | Cam Hazneli Silikon Phunnel",
      description:
        "Samsaris cam hazneli silikon phunnel nargile lüleleri: erkek ve dişi model, yedek cam iç hazne. Orijinal ürün. Havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
      h1: "Samsaris Nargile Lüleleri",
    },
  },
  en: {
    "yerli-nargile-lulesi": {
      title: "Turkish Hookah Bowls: Prices | Clay & Ceramic Bowls",
      description:
        "Turkish clay and ceramic hookah bowls: classic, phunnel and killer, male and female. Original products. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "cam-silikon-nargile-lulesi": {
      title: "Glass & Silicone Hookah Bowls: Prices | Samsaris, Quasar",
      description:
        "Glass and silicone hookah bowls: Samsaris, Caos and Quasar Raas, plus replacement bowl glass. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "phunnel-nargile-lulesi": {
      title: "Phunnel Hookah Bowls: Prices | Single-Hole Shisha Bowls",
      description:
        "Single-hole phunnel hookah bowls: Alpha Hookah, Oduman, Oblako, GT Terra and clay models. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "killer-nargile-lulesi": {
      title: "Killer Hookah Bowls: Prices | Flat-Bottom Multi-Hole",
      description:
        "Flat-bottom, multi-hole killer hookah bowls: Kong, Solaris, Alpha Strike, Werkbund, Kolos. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "alpha-hookah-nargile-lulesi": {
      title: "Alpha Hookah Hookah Bowls: Prices | Race, Strike, Turkish",
      description:
        "Original Alpha Hookah bowls: Race Phunnel PRO, Wave Phunnel, Strike Killer, Turkish Design, Leaf and Doll. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "oduman-nargile-lulesi": {
      title: "Oduman Hookah Bowls: Prices | Cappadocia, Retro, Basic",
      description:
        "Original Oduman hookah bowls: Cappadocia, Retro Phunnel and Killer, Basic ceramic, Carbo One set. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "kong-nargile-lulesi": {
      title: "Kong Hookah Bowls: Prices | Lava, Godzilla, King Kong",
      description:
        "Original Kong Bowl hookah bowls: Lava, Godzilla, Rampage, King Kong, Mummy killer and Turkish models. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "oblako-nargile-lulesi": {
      title: "Oblako Hookah Bowls: Prices | Mono, Doosha, Flow",
      description:
        "Original Oblako hookah bowls: Mono, Doosha, Flow, Trio Line, Classic L and Fungus Ovum glazed models. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "werkbund-nargile-lulesi": {
      title: "Werkbund Hookah Bowls: Prices | WE, WZ, Evo, Bionic",
      description:
        "Original Werkbund hookah bowls: WE, WE Gold, WZ, Evo, Wen, Külah and W Bionic handmade clay bowls. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "solaris-nargile-lulesi": {
      title: "Solaris Hookah Bowls: Prices | Clay, Glazed, Dark Matter",
      description:
        "Original Solaris hookah bowls: killer clay bowls, coloured glazed models, Dark Matter and Moon Edition. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "gt-terra-nargile-lulesi": {
      title: "GT Terra Hookah Bowls: Prices | Clay, Glazed, Phunnel",
      description:
        "GT Terra clay hookah bowls: glazed and unglazed, phunnel and killer, male and female. Original products. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "quasar-nargile-lulesi": {
      title: "Quasar Hookah Bowls: Prices | Raas 2, Raas Mini",
      description:
        "Quasar hookah bowls: Raas 2, Raas 2 Black and Raas Mini glass bowls, replacement glass and replicas. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "art-bowl-nargile-lulesi": {
      title: "Art Bowl Hookah Bowls: Prices | Handmade Clay",
      description:
        "Art Bowl handmade clay hookah bowls: killer clay bowls, the XL model and dark phunnel bowls. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "hype-nargile-lulesi": {
      title: "Hype Bowl Hookah Bowls: Prices | Beast, Barrel, Turkish",
      description:
        "Original Hype Bowl hookah bowls: Beast, Barrel, Turkish and Hookah Palace models in a special clay blend. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "kolos-nargile-lulesi": {
      title: "Kolos Hookah Bowls: Prices | Rikule, Harunta, Grown",
      description:
        "Original Kolos hookah bowls: Rikule, Harunta, Turkkilainen and Lymista killer bowls, Grown phunnel. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "nfx-nargile-lulesi": {
      title: "NFX Hookah Bowls: Prices | Deluxe Clay, Phunnel, Killer",
      description:
        "NFX hookah bowls: the Deluxe clay bowl and antique-wood-finish phunnel, killer and Turkish models. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
    "samsaris-nargile-lulesi": {
      title: "Samsaris Hookah Bowls: Prices | Glass & Silicone Phunnel",
      description:
        "Samsaris silicone phunnel hookah bowls with a glass chamber: male and female models, replacement glass. 5% off by bank transfer, same-day dispatch by 16:00.",
    },
  },
  ar: {
    "yerli-nargile-lulesi": {
      title: "رؤوس أركيلة تركية | فخار وطين وسيراميك والأسعار",
      description:
        "رؤوس أركيلة تركية من الفخار والطين والسيراميك: كلاسيك وPhunnel وKiller، ذكر وأنثى. منتجات أصلية. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "cam-silikon-nargile-lulesi": {
      title: "رؤوس أركيلة زجاج وسيليكون | Samsaris وQuasar والأسعار",
      description:
        "رؤوس أركيلة من الزجاج والسيليكون: Samsaris وCaos وQuasar Raas مع زجاج بديل للرأس. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "phunnel-nargile-lulesi": {
      title: "رؤوس أركيلة Phunnel بفتحة واحدة | الأسعار والأنواع",
      description:
        "رؤوس Phunnel بفتحة واحدة تحفظ العصارة داخل الرأس: Alpha Hookah وOduman وOblako وGT Terra وموديلات فخار. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "killer-nargile-lulesi": {
      title: "رؤوس أركيلة Killer بقاعدة مسطحة متعددة الفتحات | الأسعار",
      description:
        "رؤوس Killer بقاعدة مسطحة ومتعددة الفتحات لجلسة قوية: Kong وSolaris وAlpha Strike وWerkbund وKolos. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "alpha-hookah-nargile-lulesi": {
      title: "رؤوس أركيلة Alpha Hookah | الموديلات والأسعار",
      description:
        "رؤوس Alpha Hookah الأصلية: Race Phunnel PRO وWave Phunnel وStrike Killer وTurkish Design وLeaf وDoll. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "oduman-nargile-lulesi": {
      title: "رؤوس أركيلة Oduman | الموديلات والأسعار",
      description:
        "رؤوس Oduman الأصلية: Cappadocia وRetro Phunnel وKiller ورؤوس Basic السيراميك وطقم Carbo One المعدني. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "kong-nargile-lulesi": {
      title: "رؤوس أركيلة Kong | الموديلات والأسعار",
      description:
        "رؤوس Kong Bowl الأصلية: Lava وGodzilla وRampage وKing Kong وMummy Killer وTurkish وموديلات مجسّمة. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "oblako-nargile-lulesi": {
      title: "رؤوس أركيلة Oblako | الموديلات والأسعار",
      description:
        "رؤوس Oblako الأصلية: Mono وDoosha وFlow وTrio Line وClassic L وFungus Ovum المزججة. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "werkbund-nargile-lulesi": {
      title: "رؤوس أركيلة Werkbund | الموديلات والأسعار",
      description:
        "رؤوس Werkbund الأصلية: WE وWE Gold وWZ وEvo وWen وKülah وW Bionic، طين مصنوع يدويًا. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "solaris-nargile-lulesi": {
      title: "رؤوس أركيلة Solaris | الموديلات والأسعار",
      description:
        "رؤوس Solaris الأصلية: رؤوس Killer طينية سميكة الجدار، موديلات مزججة ملونة، Dark Matter وMoon Edition. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "gt-terra-nargile-lulesi": {
      title: "رؤوس أركيلة GT Terra | الموديلات والأسعار",
      description:
        "رؤوس GT Terra الفخارية: مزججة وغير مزججة، Phunnel وKiller، ذكر وأنثى. منتجات أصلية. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "quasar-nargile-lulesi": {
      title: "رؤوس أركيلة Quasar | الموديلات والأسعار",
      description:
        "رؤوس Quasar: Raas 2 وRaas 2 Black وRaas Mini بحجرة زجاج بوروسيليكات، زجاج بديل وخيارات ريبليكا. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "art-bowl-nargile-lulesi": {
      title: "رؤوس أركيلة Art Bowl | الموديلات والأسعار",
      description:
        "رؤوس Art Bowl الطينية المصنوعة يدويًا: رؤوس Killer وموديل XL ورؤوس Dark Phunnel. منتجات أصلية. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "hype-nargile-lulesi": {
      title: "رؤوس أركيلة Hype Bowl | الموديلات والأسعار",
      description:
        "رؤوس Hype Bowl الأصلية: موديلات Beast وBarrel وTurkish وHookah Palace من خليط طين خاص. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "kolos-nargile-lulesi": {
      title: "رؤوس أركيلة Kolos | الموديلات والأسعار",
      description:
        "رؤوس Kolos الأصلية: Rikule وHarunta وTurkkilainen وLymista بنمط Killer ورأس Grown Phunnel الطيني. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "nfx-nargile-lulesi": {
      title: "رؤوس أركيلة NFX | الموديلات والأسعار",
      description:
        "رؤوس NFX: رأس Deluxe الفخاري وموديلات Phunnel وKiller وTurkish بزخرفة خشب معتّق. منتجات أصلية. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
    "samsaris-nargile-lulesi": {
      title: "رؤوس أركيلة Samsaris | الموديلات والأسعار",
      description:
        "رؤوس Samsaris Phunnel من السيليكون بحجرة زجاجية: موديل ذكر وأنثى وزجاج داخلي بديل. منتجات أصلية. خصم 5% للتحويل البنكي، وشحن في نفس اليوم قبل 16:00.",
    },
  },
};

// 2026-11-19 rollback test: celik-takimlar, klasik-takimlar and
// bitkisel-urunler (until 2026-12-10; kozlukler 2026-12-07 → 12-21, A5) are back on the generated title and intro description they
// had before 2026-11-11 (their impressions fell 40–75% the day after their own
// titles went live). Re-add one only after comparing Search Console again.
export const CATEGORY_SEO: Record<string, CategorySeo> = {
  // (/kozlukler ran its own title from 2026-12-07 to 2026-12-21, growth audit
  // A5: "Nargile Közlükleri: Modeller ve Fiyatlar". Clicks 38→17, position
  // 6.95→9.22: back on the generated title it ranked with before.)
  // 2026-12-10 (Faz A4, the owner's call): back on a title of its own after the
  // 2026-11-19 rollback. The shelf's searches are "nargile melası", "bitkisel
  // nargile", "nikotinsiz …" — the generic "Bitkisel Ürünler Modelleri ve
  // Fiyatları" names none of them. Law 4207: composition and pack facts only,
  // "tütün" only in the manufacturer's composition statement. Compare clicks
  // and impressions in Search Console before 2026-12-24 (see the rollback note).
  // 2026-12-21 (owner): no wording against what the products are — the title
  // names "bitkisel nargile ürünleri", the description "karışımları".
  "bitkisel-urunler": {
    title: "Bitkisel Nargile Ürünleri ve Tütünsüz Melas Çeşitleri",
    description:
      "Tütün ve nikotin içermeyen (üretici beyanı) bitkisel nargile karışımları: Falcon 250 gr ve Cosmic 200 gr paketlerde aroma çeşitleri. 18 yaş altına satılmaz.",
    absolute: true,
    h1: "Bitkisel Nargile Ürünleri",
  },
  // "nargile takımı" (10.5k real impressions in 90 days, position 8–11 until the
  // 2026-10-29 address change, 15–35 after) and "nargile takımı fiyatları": the
  // hub is their page. Within 60 characters, and the shop's name as every page has it.
  "nargile-takimlari": {
    title: "Nargile Takımı Modelleri ve Fiyatları | Nargile Malzemesi",
    description:
      "Nargile takımı modelleri ve fiyatları: Rus, çelik, kahveci (klasik), masaüstü ve çantalı takımlar. Orijinal ürün güvencesi, 3.000 TL üzeri ücretsiz kargo.",
    absolute: true,
    h1: "Nargile Takımı Modelleri ve Fiyatları",
  },
  // "oduman nargile" (1k impressions, CTR 0.2%), "oduman", "o duman nargile".
  // 2026-11-18: still CTR 0.3% at position ~10 for "oduman nargile" (326
  // impressions in two weeks): the query first, and what sets the shop apart.
  // 2026-11-19: "oduman nargile" + "o duman nargile" 1.2k impressions in 28
  // days, CTR under 0.9%: both spellings in the title, the models by name.
  // 2026-11-30: "oduman nargile" 360 impressions in 28 days, CTR 0.4%, position 10:
  // the exact query leads, both spellings and the models searched by name follow.
  oduman: {
    title: "Oduman Nargile Fiyatları | O Duman Infinity, Cosmo, N2",
    description:
      "Oduman (O Duman) nargile takımları: Infinity, Cosmo, N2 Travel çantalı modeller, yedek şişe ve lüle. Orijinal ürün, peşin fiyatına 3 taksit, aynı gün kargo.",
    absolute: true,
  },
  // "sultan nargile" (~500 impressions in two weeks, position ~8) lands on
  // single products, not on the brand's shelf (2026-11-18).
  sultan: {
    title: "Sultan Nargile Takımları: Nirvana ve Çantalı Modeller",
    description:
      "Sultan Nargile takımları: Nirvana serisi yer tipi, masaüstü ve 35 cm çantalı modeller, yedek şişe ve aksesuarlar. 3.000 TL üzeri ücretsiz kargo.",
    absolute: true,
  },
  // "quasar lüle" (~200 impressions, position ~10) lands on a single product (2026-11-18).
  "quasar-luleler": {
    title: "Quasar Lüle: Raas 2, Raas Mini ve Yedek Lüle Camı",
    description:
      "Quasar lüle çeşitleri: borosilikat cam hazneli Raas 2, Raas 2 Black ve Raas Mini ile yedek Raas lüle camı. Orijinal Quasar ürünleri, hızlı kargo.",
  },
  // "sipsi" (3.5k impressions in 90 days, position 4.3, CTR 0.2%), "nargile sipsi",
  // "sipsi nargile", "nargile sipsisi": the word itself leads. At /sipsiler again
  // since 2026-11-17 (it was /plastik-ve-slikon-sipsiler, which now leads here).
  // 2026-11-19: still CTR 0.3–1.9% at position 7.5–10 (~2k impressions in 28
  // days): "nargile sipsisi" and "fiyatları" in the title; the H1 stays.
  // 2026-11-30: "sipsi" 580 impressions in 28 days at position 11, shared with
  // /ozel-sipsiler (then titled "Sipsiler Modelleri…"): this page keeps the
  // plain word and the plastic/silicone kind; the special models go there.
  sipsiler: {
    title: "Nargile Sipsi Fiyatları | Plastik ve Silikon Sipsi Çeşitleri",
    description:
      "Hijyenik plastik ve silikon nargile sipsisi çeşitleri; perakende ve toptan sipsi fiyatları. Havale %5 indirim, hafta içi 16:00'ya kadar aynı gün kargo.",
    absolute: true,
    h1: "Sipsi Çeşitleri: Plastik ve Silikon Nargile Sipsileri",
  },
  // The special mouthpieces' shelf (its name is "Sipsiler", which made its
  // generated title compete with /sipsiler for "sipsi", 2026-11-30): its own
  // words lead — "kehribar sipsi" (position 3.6), "özel sipsi" (7.8).
  "ozel-sipsiler": {
    title: "Özel Sipsi Modelleri ve Fiyatları: Kehribar, Askılı, Çelik",
    description:
      "Kehribar, askılı ve çelik özel sipsi modelleri: Werkbund, Oduman, Liger. Orijinal ürün güvencesi, havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
    absolute: true,
    h1: "Özel Sipsiler: Kehribar, Askılı ve Çelik Sipsi Modelleri",
  },
  // "marpuç" (865 impressions, CTR 0.6%), "nargile marpucu", "nargile marpuç", "marpuc".
  // 2026-11-19: "marpuç" CTR 0.5% at position 8.5: the old title ran past 60
  // characters and was cut; now it fits, with "fiyatları".
  marpuclar: {
    title: "Nargile Marpucu Çeşitleri ve Fiyatları | Silikon Marpuç",
    description:
      "Nargile marpucu çeşitleri: yıkanabilir silikon, deri ve özel tasarım marpuçlar; Naimi, NFX ve daha fazlası. Perakende ve toptan marpuç fiyatları, hızlı kargo.",
    absolute: true,
  },
  // "mr wood nargile" (888 impr, pos 2.4), "mr wood" (385, pos 4.0), "mr.wood prisma".
  "mr-wood": {
    title: "Mr. Wood Nargile Takımları ve Fiyatları | Orijinal Mr Wood",
    description:
      "Ceviz ve mermer detaylı Mr. Wood nargile takımları ve şişeleri: orijinal ürün güvencesi, uygun fiyat ve 3.000 TL üzeri ücretsiz kargo.",
  },
  // "nargile lüle" (256 impr, pos 10.3, CTR 0.4%), "lüle" (125, pos 9.2), "lüle nargile" (239, 0 clicks).
  // 2026-11-17: "phunnel lüle" (1.1k impressions in 90 days), "toprak lüle" (630, pos 1.7, CTR 1.6%),
  // "seramik lüle" (551), "erkek lüle" / "dişi lüle" (423 each) — the types lead; the closing
  // passage has a section and product links for each.
  // 2026-11-30: 1.5k impressions in 28 days at position 9, CTR 2.5%: "fiyatları"
  // in the title (the H1 keeps "Çeşitleri"), phunnel first among the types.
  "luleler": {
    title: "Nargile Lülesi Fiyatları: Phunnel, Killer, Toprak, Seramik",
    absolute: true,
    description:
      "Toprak, seramik, phunnel, killer ve cam nargile lüleleri; erkek ve dişi modeller. Orijinal ürün güvencesi, havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
    h1: "Nargile Lülesi Çeşitleri",
  },
  // "nargile kömürü" (1.6k impr, pos 10.3, CTR 2%), "nargile kömürü fiyat", "nargile kömür". No free-shipping line: the coal rule.
  // 2026-11-19: 1.4k impressions at position ~10.8, CTR 1.9%: "fiyat" searches lead.
  "komurler": {
    title: "Nargile Kömürü Fiyatları ve Çeşitleri | Hindistan Cevizi",
    description:
      "Nargile kömürü fiyatları: SultanCoco, One Nation, BuCoco, Adya Coco's küp hindistan cevizi kömürleri; 27'li, 28'li kutu ve 20 kg toptan paket, hızlı kargo.",
  },
  // "hookah" (1.7k impr, pos 6.4, CTR 0.9%), "hookah nargile" (421, CTR 1.2%).
  // 2026-11-19: "hookah" 1.7k impressions at position 6.8, CTR 0.8%: the word on its own.
  // 2026-11-30: "hookah" 1.1k impressions in 28 days, CTR 0.4%, position 8.4.
  "legend": {
    title: "Legend Hookah Nargile Takımı Fiyatları | Orijinal Hookah",
    description:
      "Orijinal Legend Hookah nargile takımları: masaüstü, çelik ve çantalı hookah modelleri. Peşin fiyatına 3 taksit, 16:00'ya kadar aynı gün kargo.",
    absolute: true,
  },
  // "panada nargile" (560 impressions in 28 days, position 10.5, CTR 1.4%) and
  // "panada nargile takımı": the generated title said "Panada Hookah Modelleri".
  panada: {
    title: "Panada Nargile Takımı Fiyatları | Orijinal Panada Hookah",
    description:
      "Orijinal Panada Hookah nargile takımları: Bobby robot ve modern modeller. Peşin fiyatına 3 taksit, havale %5 indirim, 16:00'ya kadar aynı gün kargo.",
    absolute: true,
  },
  // "masa üstü nargile" (250 impr, pos 13.1, down 93%), "masa üstü nargile takımı" (117, pos 4.6). No LED: none of its products is.
  "masaustu-takimlar": {
    title: "Masaüstü Nargile Takımları ve Fiyatları | Masa Üstü Modeller",
    description:
      "Kısa boylu, kompakt masaüstü nargile takımları: Legend Hookah, Oduman, Panada ve Quasar modelleri. Küçük alanlar için, 3.000 TL üzeri ücretsiz kargo.",
  },
  // "rus nargile takımı" (187 impr, pos 4.7), "rus nargile takımları" (186, pos 5.5). Darkside sets are unpublished: not named.
  "rus-takimlar": {
    title: "Rus Nargile Takımları ve Fiyatları",
    description:
      "Alpha Hookah, Steamulation, Union ve daha fazlası: hafif çekişli, kolay temizlenen Rus nargile takımı modelleri. 3.000 TL üzeri ücretsiz kargo.",
  },
  // "nargile malzemeleri" (775 impr, pos 5.0, down from 3.8), "nargile aksesuarları" (138, pos 13.1).
  "malzemeler": {
    title: "Nargile Malzemeleri ve Aksesuarları | Ocak, Folyo, Rüzgarlık",
    description:
      "Elektrikli ocaklar, folyolar, rüzgarlıklar, çakmaklar ve daha fazlası: Clipper, Zemu, Mococo, Steamulation gibi markaların orijinal nargile malzemeleri.",
  },
  // Shoppers search "yedek cam" / "nargile camı" (2k impressions, 0 clicks, on a
  // bowl part); the shop calls them şişe, and the page and product names stay
  // so. The title bridges the two; the types are what is stocked (geçme,
  // Legend's kilitli and vidalı, the brands' own) — no "Rus" range is.
  siseler: {
    title: "Nargile Şişeleri ve Yedek Cam Çeşitleri | Geçme & Markalı",
    description:
      "Kırılan takımınıza uygun orijinal nargile şişesi ve yedek cam modelleri: geçme (contalı), kilitli ve vidalı şişeler; Oduman, Legend, Mr.Wood, Steamulation.",
  },
  ...KOMUR_ALT.tr,
  ...LULE_ALT.tr,
};

/**
 * The English and Arabic pages with their own title and description, for the
 * searches they are found by in that language (Search Console, 2026-11-30).
 * The H1 stays the category's translated name.
 */
export const CATEGORY_SEO_INTL: Partial<Record<Locale, Record<string, CategorySeo>>> = {
  en: {
    ...KOMUR_ALT.en,
    ...LULE_ALT.en,
    // "panada hookah", "panada nargile", "panada shisha": ~130 impressions in 28 days at position 7, CTR 2.4%.
    panada: {
      title: "Panada Hookah Sets & Prices | Original Panada Shisha",
      description:
        "Original Panada Hookah sets, including the Bobby robot hookah and modern models. Genuine products, same-day dispatch on orders placed by 16:00 (Mon–Fri).",
      absolute: true,
    },
    // Its own title: the category's English name ("Hookah Bases") is the
    // /en/siseler group's too, so both pages had one title (audit 2026-12-01).
    // This shelf is the spare glass bases of many models.
    "sise-cesitleri": {
      title: "Replacement Hookah Bases & Glass Vases: Prices",
      description:
        "Spare glass hookah bases in many shapes and sizes: Legend Hookah, Nirvana, crystal-cut, decorated and wide-base models. Same-day dispatch by 16:00.",
    },
  },
  ar: {
    ...KOMUR_ALT.ar,
    ...LULE_ALT.ar,
    // "راس اركيلة" and its spellings, position 4–7, no clicks.
    luleler: {
      title: "راس أركيلة ورؤوس شيشة: Killer وPhunnel وفخار | الأسعار",
      description:
        "رؤوس أركيلة وشيشة أصلية: Killer وPhunnel وفخار وسيراميك وزجاج من Kong وOblako وSolaris وArt Bowl. أسعار جملة للمقاهي، وشحن في نفس اليوم للطلبات قبل 16:00.",
      absolute: true,
    },
    // "كالود" — in Arabic the trade's word for any heat management device, not
    // only the brand (Search Console, 2026-12-21: position 4.1, 144
    // impressions, no clicks): the word leads, with the Kaloud Lotus models the
    // shelf has and the brands beside them. The H1 stays the translated name.
    kozlukler: {
      title: "كالود الشيشة ومنظمات الحرارة: Kaloud Lotus وLegend | الأسعار",
      description:
        "كالود ومنظمات حرارة الشيشة الأصلية: Kaloud Lotus 1 وLotus 2 وLegend وMaxx Royal وCopper Balance. حرارة ثابتة بدون ورق ألمنيوم، وشحن سريع من إسطنبول.",
      absolute: true,
    },
    // "فحم اركيلة تركي" (position 6.3, no clicks). No free-shipping line: the coal rule.
    komurler: {
      title: "فحم أركيلة تركي من جوز الهند | الأسعار والأنواع",
      description:
        "فحم أركيلة وشيشة تركي طبيعي من جوز الهند: One Nation وSultanCoco وBucoco وBlack Coco، من 1 كغ إلى كرتونة 20 كغ. شحن في نفس اليوم للطلبات قبل 16:00.",
      absolute: true,
    },
  },
};

/** A category's own title and description on its page in `locale`, if it has them. */
export function categorySeo(slug: string, locale: Locale): CategorySeo | undefined {
  return locale === "tr" ? CATEGORY_SEO[slug] : CATEGORY_SEO_INTL[locale]?.[slug];
}
