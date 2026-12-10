import { defineMessages } from "@/lib/i18n/messages";

/**
 * /toptan-satis: the trade-supply page and its application form.
 *
 * Law 4207: every line is about supply — stock, invoices, carriage, price
 * groups, compatibility — and nothing invites use. No "keyif", "zevk",
 * "duman", tobacco or flavour wording, in any language.
 */

export const BUSINESS_TYPES = ["CAFE", "RETAIL", "WHOLESALE", "ECOMMERCE", "OTHER"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];
export const PRODUCT_GROUPS = [
  "nargile-takimlari",
  "luleler",
  "marpuclar",
  "komurler",
  "kozlukler",
  "siseler",
  "malzemeler",
  "bitkisel-urunler",
] as const;
export type ProductGroup = (typeof PRODUCT_GROUPS)[number];
export const VOLUME_BANDS = ["lt10k", "10k-50k", "50k-150k", "gt150k"] as const;
export type VolumeBand = (typeof VOLUME_BANDS)[number];

export const WHOLESALE_HREF = "/toptan-satis";

interface WholesaleMessages {
  metaTitle: string;
  metaDescription: string;
  heading: string;
  crumb: string;
  intro: string;
  points: { title: string; text: string }[];
  stepsTitle: string;
  steps: { title: string; text: string }[];
  formTitle: string;
  formIntro: string;
  fields: {
    company: string;
    contact: string;
    phone: string;
    email: string;
    city: string;
    district: string;
    businessType: string;
    groups: string;
    volume: string;
    taxNumber: string;
    taxOffice: string;
    note: string;
    optional: string;
    /** The closed panel holding district, volume and tax details. */
    more: string;
  };
  businessTypes: Record<BusinessType, string>;
  groups: Record<ProductGroup, string>;
  volumes: Record<VolumeBand, string>;
  choose: string;
  consent: { before: string; link: string; after: string };
  submit: string;
  sending: string;
  problems: {
    required: string;
    phone: string;
    email: string;
    groups: string;
    taxNumber: string;
    consent: string;
    tooMany: string;
    failed: string;
  };
  done: { title: string; text: string };
  otherWays: string;
  call: string;
  whatsapp: string;
  account: { text: string; link: string };
  footerLink: string;
  /** Under the form: what the shop supplies in bulk, with links to the shelves. */
  supply: { title: string; paragraphs: string[]; linksLabel: string; links: { href: string; label: string }[] };
  /** Questions a business asks before applying; also the page's FAQPage markup. */
  faqTitle: string;
  faq: { q: string; a: string }[];
}

export const wholesaleMessages = defineMessages<WholesaleMessages>({
  tr: {
    metaTitle: "Toptan Nargile Malzemeleri ve Bayi Başvurusu | Nargile Malzemesi",
    metaDescription:
      "Kafe, lounge, mağaza ve bayiler için toptan nargile malzemesi tedariki: işletmeye özel fiyat grubu, faturalı satış, anlaşmalı kargo. Başvuru formu.",
    heading: "Toptan Satış ve Bayi Başvurusu",
    crumb: "Toptan Satış",
    intro:
      "Kafe, lounge, perakende mağaza, toptancı ve e-ticaret işletmelerine nargile takımı, lüle, marpuç, kömür, közlük ve yedek parça tedarik ediyoruz. Başvurunuz incelendikten sonra işletmenize özel fiyat grubu tanımlanır ve siparişlerinizi online hesabınızdan verirsiniz.",
    points: [
      {
        title: "İstanbul stoğundan tedarik",
        text: "2008'den bu yana İstanbul'da faaliyet gösteriyoruz. Sultan Nargile ve Legend Hookah üretimi ile Oduman distribütörlüğü stoklarımızdan karşılanır; stok bilgisi her ürün sayfasında güncel gösterilir.",
      },
      {
        title: "İşletmeye özel fiyat grupları",
        text: "Kafe, Toptan ve Bayi fiyat grupları ayrı tanımlıdır. Hesabınız onaylandığında size tanımlanan fiyatlar giriş yaptığınızda tüm katalogda görünür.",
      },
      {
        title: "Anlaşmalı kargo ve koli sevkiyatı",
        text: "Türkiye geneline anlaşmalı kargo ile gönderim yapılır. Yüksek hacimli siparişlerde koli sevkiyatı ekibimizle birlikte planlanır.",
      },
      {
        title: "Faturalı çalışma",
        text: "Tüm satışlar firma unvanınıza faturalandırılır. Vergi levhası ve gerekli belgeler başvuru doğrulama aşamasında istenir.",
      },
    ],
    stepsTitle: "Süreç",
    steps: [
      { title: "Başvuru", text: "Aşağıdaki formu doldurun; işletme bilgileriniz ekibimize iletilir." },
      {
        title: "İşletme doğrulama ve fiyat grubu",
        text: "Ekibimiz sizinle iletişime geçer, belgelerinizi kontrol eder ve işletmenize uygun fiyat grubunu tanımlar.",
      },
      { title: "Online bayi panelinden sipariş", text: "Hesabınızla giriş yaparak size özel fiyatlarla sipariş verir, faturanızı ve kargo takibinizi izlersiniz." },
    ],
    formTitle: "Başvuru formu",
    formIntro: "Zorunlu alanlar işaretlidir. Bilgileriniz yalnızca başvurunuzu değerlendirmek için kullanılır.",
    fields: {
      company: "İşletme / Firma Adı",
      contact: "Yetkili Adı Soyadı",
      phone: "Telefon",
      email: "E-posta",
      city: "İl",
      district: "İlçe",
      businessType: "İşletme türü",
      groups: "İlgilenilen ürün grupları",
      volume: "Tahmini aylık alım hacmi",
      taxNumber: "Vergi no / TCKN",
      taxOffice: "Vergi dairesi",
      note: "Not",
      optional: "isteğe bağlı",
      more: "Ek işletme ve vergi bilgileri (isteğe bağlı)",
    },
    businessTypes: {
      CAFE: "Kafe / Lounge",
      RETAIL: "Perakende Mağaza",
      WHOLESALE: "Toptancı / Bayi",
      ECOMMERCE: "E-ticaret",
      OTHER: "Diğer",
    },
    groups: {
      "nargile-takimlari": "Nargile takımları",
      luleler: "Lüleler",
      marpuclar: "Marpuçlar",
      komurler: "Nargile kömürleri",
      kozlukler: "Közlükler ve ısı yönetimi",
      siseler: "Şişeler",
      malzemeler: "Yedek parça ve malzemeler",
      "bitkisel-urunler": "Bitkisel ürünler",
    },
    volumes: {
      lt10k: "10.000 TL altı",
      "10k-50k": "10.000 – 50.000 TL",
      "50k-150k": "50.000 – 150.000 TL",
      gt150k: "150.000 TL üzeri",
    },
    choose: "Seçin",
    consent: {
      before: "",
      link: "KVKK Aydınlatma Metni",
      after: "'ni okudum; başvurumun değerlendirilmesi için bilgilerimin işlenmesini kabul ediyorum.",
    },
    submit: "Başvuruyu gönder",
    sending: "Gönderiliyor…",
    problems: {
      required: "Bu alanı doldurun.",
      phone: "Geçerli bir telefon numarası yazın.",
      email: "Geçerli bir e-posta adresi yazın.",
      groups: "En az bir ürün grubu seçin.",
      taxNumber: "Vergi numarası 10 (VKN) veya 11 (TCKN) haneli olmalı.",
      consent: "Devam etmek için KVKK aydınlatma metnini onaylayın.",
      tooMany: "Çok fazla başvuru gönderildi. Lütfen daha sonra tekrar deneyin veya bizi telefonla arayın.",
      failed: "Başvuru gönderilemedi. Lütfen tekrar deneyin veya bizi telefonla arayın.",
    },
    done: {
      title: "Başvurunuz alındı",
      text: "Ekibimiz işletme bilgilerinizi inceleyip en kısa sürede sizinle iletişime geçecek.",
    },
    otherWays: "Sorularınız için:",
    call: "Telefon",
    whatsapp: "WhatsApp",
    account: { text: "Doğrudan kurumsal hesap açmak isterseniz:", link: "Kurumsal üyelik" },
    footerLink: "Toptan Satış",
    supply: {
      title: "Kafe ve bayiler için toptan nargile malzemeleri",
      paragraphs: [
        "Toptan nargile takımı alımında Sultan Nargile ve Legend Hookah üretimimizle Oduman distribütörlüğündeki modeller İstanbul stoğumuzdan karşılanır. Çelik, klasik (kahveci), Rus tipi, masaüstü ve çantalı takımların yanında yedek şişe, lüle, conta ve difüzör gibi parçalar da aynı hesaptan sipariş edilir.",
        "Toptan nargile kömürü tarafında Black Coco's, Coco Pearls, Adya Coco's, One Nation ve BuCoco gibi hindistan cevizi kabuğu kömürleri 26'lık, 27'lik ve 28'lik küp ölçüleriyle 1 kg paket ve 20 kg koli seçenekleriyle listelenir. Kafe ve lounge işletmeleri için tek kullanımlık marpuç, közlük ve elektrikli ocak gibi işletme ekipmanları da katalogdadır.",
      ],
      linksLabel: "Toptan alımda en çok istenen ürün grupları",
      links: [
        { href: "/nargile-takimlari", label: "Nargile takımları" },
        { href: "/komurler", label: "Nargile kömürleri" },
        { href: "/luleler", label: "Lüleler" },
        { href: "/tek-kullanimlik-marpuclar", label: "Tek kullanımlık marpuçlar" },
        { href: "/kozlukler", label: "Közlükler" },
        { href: "/elektrikli-ocaklar", label: "Elektrikli ocaklar" },
        { href: "/malzemeler", label: "Yedek parça ve malzemeler" },
      ],
    },
    faqTitle: "Toptan satış hakkında sık sorulan sorular",
    faq: [
      {
        q: "Toptan nargile takımı fiyatlarını nasıl görebilirim?",
        a: "Başvurunuz onaylandığında işletmenize Kafe, Toptan veya Bayi fiyat grubu tanımlanır. Giriş yaptığınızda bu fiyatlar takımlar dahil tüm katalogda görünür; siparişinizi online hesabınızdan verirsiniz.",
      },
      {
        q: "Toptan nargile kömürü tedarik ediyor musunuz?",
        a: "Evet. Hindistan cevizi kabuğu kömürleri marka ve küp ölçüsüne göre 1 kg paket ve 20 kg koli olarak listelenir. Hangi ölçü ve paketin stokta olduğu her ürün sayfasında güncel gösterilir.",
      },
      {
        q: "Kafe ve bayiler hangi ürün gruplarını alabilir?",
        a: "Nargile takımları, lüleler, marpuçlar (tek kullanımlık modeller dahil), közlükler, yedek şişeler, elektrikli ocaklar ve conta, difüzör, tahliye bilyesi gibi yedek parçaların tamamı işletme hesabından sipariş edilebilir.",
      },
      {
        q: "Satışlar faturalı mı, kargo nasıl gönderiliyor?",
        a: "Tüm satışlar firma unvanınıza faturalandırılır. Türkiye geneline anlaşmalı kargo ile gönderim yapılır; yüksek hacimli siparişlerde koli sevkiyatı ekibimizle birlikte planlanır.",
      },
      {
        q: "Başvuru için hangi bilgiler gerekiyor?",
        a: "Formdaki altı zorunlu alan yeterlidir: işletme adı, yetkili, telefon, e-posta, il ve işletme türü. Doğrulama aşamasında ekibimiz sizinle iletişime geçer ve vergi levhası gibi belgeleri ister.",
      },
    ],
  },
  en: {
    metaTitle: "Wholesale Hookah Supplies & Dealer Application | Nargile Malzemesi",
    metaDescription:
      "Wholesale hookah equipment supply for cafés, lounges, shops and dealers: a price group for your business, invoiced sales, contracted shipping. Apply online.",
    heading: "Wholesale & Dealer Application",
    crumb: "Wholesale",
    intro:
      "We supply hookah sets, bowls, hoses, charcoal, heat management devices and spare parts to cafés, lounges, retail shops, wholesalers and online stores. Once your application is reviewed, a price group is set for your business and you order from your online account.",
    points: [
      {
        title: "Supplied from our Istanbul stock",
        text: "In business in Istanbul since 2008: Sultan Nargile and Legend Hookah manufacturing and Oduman distribution are supplied from our stock; each product page shows current availability.",
      },
      {
        title: "Price groups for businesses",
        text: "Café, Wholesale and Dealer price groups are set separately. Once your account is approved, your prices appear across the catalogue when you sign in.",
      },
      {
        title: "Contracted shipping and carton dispatch",
        text: "Orders ship across Turkey with our contracted carrier. Large orders are dispatched by carton, planned with our team.",
      },
      {
        title: "Invoiced sales",
        text: "Every sale is invoiced to your company. A tax certificate and the required documents are requested during verification.",
      },
    ],
    stepsTitle: "How it works",
    steps: [
      { title: "Application", text: "Fill in the form below; your business details reach our team." },
      {
        title: "Business verification and price group",
        text: "Our team contacts you, checks your documents and sets the price group that fits your business.",
      },
      { title: "Order from your dealer account", text: "Sign in to order at your prices and follow your invoices and shipments." },
    ],
    formTitle: "Application form",
    formIntro: "Required fields are marked. Your details are used only to review your application.",
    fields: {
      company: "Business / company name",
      contact: "Contact person",
      phone: "Phone",
      email: "E-mail",
      city: "City / province",
      district: "District",
      businessType: "Business type",
      groups: "Product groups of interest",
      volume: "Estimated monthly purchase volume",
      taxNumber: "Tax number / TC Kimlik",
      taxOffice: "Tax office",
      note: "Note",
      optional: "optional",
      more: "More business and tax details (optional)",
    },
    businessTypes: {
      CAFE: "Café / lounge",
      RETAIL: "Retail shop",
      WHOLESALE: "Wholesaler / dealer",
      ECOMMERCE: "Online store",
      OTHER: "Other",
    },
    groups: {
      "nargile-takimlari": "Hookah sets",
      luleler: "Bowls",
      marpuclar: "Hoses",
      komurler: "Hookah charcoal",
      kozlukler: "Heat management devices",
      siseler: "Bases",
      malzemeler: "Spare parts and supplies",
      "bitkisel-urunler": "Herbal products",
    },
    volumes: {
      lt10k: "Under 10,000 TL",
      "10k-50k": "10,000 – 50,000 TL",
      "50k-150k": "50,000 – 150,000 TL",
      gt150k: "Over 150,000 TL",
    },
    choose: "Select",
    consent: {
      before: "I have read the ",
      link: "privacy notice (KVKK)",
      after: " and agree to my details being processed to review my application.",
    },
    submit: "Send application",
    sending: "Sending…",
    problems: {
      required: "Fill in this field.",
      phone: "Enter a valid phone number.",
      email: "Enter a valid e-mail address.",
      groups: "Select at least one product group.",
      taxNumber: "A tax number has 10 (VKN) or 11 (TCKN) digits.",
      consent: "Please confirm the privacy notice to continue.",
      tooMany: "Too many applications were sent. Please try again later or call us.",
      failed: "The application could not be sent. Please try again or call us.",
    },
    done: {
      title: "Application received",
      text: "Our team will review your business details and contact you shortly.",
    },
    otherWays: "Questions:",
    call: "Phone",
    whatsapp: "WhatsApp",
    account: { text: "To open a business account directly:", link: "Business sign-up" },
    footerLink: "Wholesale",
    supply: {
      title: "Wholesale hookah supplies for cafés and dealers",
      paragraphs: [
        "Wholesale orders of hookah sets are supplied from our Istanbul stock: our own Sultan Nargile and Legend Hookah production and the Oduman models we distribute. Steel, classic, Russian-style, tabletop and travel sets can be ordered from the same account as spare bottles, bowls, gaskets and diffusers.",
        "For wholesale hookah charcoal, coconut-shell brands such as Black Coco's, Coco Pearls, Adya Coco's, One Nation and BuCoco are listed in 26, 27 and 28 mm cubes, in 1 kg packs and 20 kg cases. Business equipment for cafés and lounges — disposable hoses, heat management devices and electric burners — is in the catalogue too.",
      ],
      linksLabel: "Product groups most asked for in bulk",
      links: [
        { href: "/nargile-takimlari", label: "Hookah sets" },
        { href: "/komurler", label: "Hookah charcoal" },
        { href: "/luleler", label: "Bowls" },
        { href: "/tek-kullanimlik-marpuclar", label: "Disposable hoses" },
        { href: "/kozlukler", label: "Heat management devices" },
        { href: "/elektrikli-ocaklar", label: "Electric charcoal burners" },
        { href: "/malzemeler", label: "Spare parts and supplies" },
      ],
    },
    faqTitle: "Wholesale: frequently asked questions",
    faq: [
      {
        q: "How do I see wholesale prices for hookah sets?",
        a: "Once your application is approved, your business is given the Café, Wholesale or Dealer price group. When you sign in, those prices show across the whole catalogue, and you order from your online account.",
      },
      {
        q: "Do you supply hookah charcoal in bulk?",
        a: "Yes. Coconut-shell charcoal is listed by brand and cube size in 1 kg packs and 20 kg cases. Each product page shows which sizes and packs are in stock.",
      },
      {
        q: "Which product groups can cafés and dealers order?",
        a: "Hookah sets, bowls, hoses (disposable ones included), heat management devices, spare bottles, electric burners and spare parts such as gaskets, diffusers and purge balls can all be ordered from a business account.",
      },
      {
        q: "Are sales invoiced, and how is shipping handled?",
        a: "Every sale is invoiced to your company. Orders ship across Turkey with our contracted carrier; for high-volume orders, case shipments are planned with our team.",
      },
      {
        q: "What do I need to apply?",
        a: "The six required fields of the form are enough: business name, contact person, phone, e-mail, city and business type. During verification our team contacts you and asks for documents such as your tax certificate.",
      },
    ],
  },
  ar: {
    metaTitle: "مستلزمات النرجيلة بالجملة وطلب الوكالة | Nargile Malzemesi",
    metaDescription:
      "توريد معدات النرجيلة بالجملة للمقاهي والمتاجر والوكلاء: مجموعة أسعار خاصة بنشاطك، مبيعات بفاتورة، شحن متعاقد عليه. قدّم طلبك عبر الإنترنت.",
    heading: "البيع بالجملة وطلب الوكالة",
    crumb: "البيع بالجملة",
    intro:
      "نورّد أطقم النرجيلة والرؤوس واللّيات والفحم وأدوات إدارة الحرارة وقطع الغيار للمقاهي والمتاجر وتجار الجملة والمتاجر الإلكترونية. بعد مراجعة طلبك تُحدَّد مجموعة أسعار لنشاطك وتطلب من حسابك عبر الإنترنت.",
    points: [
      {
        title: "توريد من مخزوننا في إسطنبول",
        text: "نعمل في إسطنبول منذ 2008: إنتاج Sultan Nargile و Legend Hookah وتوزيع Oduman يُورَّد من مخزوننا، وتعرض كل صفحة منتج حالة التوفر الحالية.",
      },
      {
        title: "مجموعات أسعار للأنشطة التجارية",
        text: "مجموعات أسعار المقاهي والجملة والوكلاء محددة بشكل منفصل. بعد اعتماد حسابك تظهر أسعارك في الكتالوج كاملاً عند تسجيل الدخول.",
      },
      {
        title: "شحن متعاقد عليه وإرسال بالكرتون",
        text: "يتم الشحن إلى جميع أنحاء تركيا عبر شركة شحن متعاقد معها. تُخطَّط الطلبات الكبيرة للإرسال بالكرتون مع فريقنا.",
      },
      {
        title: "مبيعات بفاتورة",
        text: "تصدر فاتورة كل عملية بيع باسم شركتك. تُطلب شهادة الضريبة والمستندات اللازمة أثناء التحقق.",
      },
    ],
    stepsTitle: "خطوات العمل",
    steps: [
      { title: "تقديم الطلب", text: "املأ النموذج أدناه لتصل بيانات نشاطك إلى فريقنا." },
      { title: "التحقق ومجموعة الأسعار", text: "يتواصل معك فريقنا ويراجع مستنداتك ويحدد مجموعة الأسعار المناسبة لنشاطك." },
      { title: "الطلب من حساب الوكيل", text: "سجّل الدخول لتطلب بأسعارك وتتابع فواتيرك وشحناتك." },
    ],
    formTitle: "نموذج الطلب",
    formIntro: "الحقول الإلزامية مُعلَّمة. تُستخدم بياناتك لمراجعة طلبك فقط.",
    fields: {
      company: "اسم النشاط / الشركة",
      contact: "الشخص المسؤول",
      phone: "الهاتف",
      email: "البريد الإلكتروني",
      city: "المدينة / الولاية",
      district: "المنطقة",
      businessType: "نوع النشاط",
      groups: "مجموعات المنتجات المطلوبة",
      volume: "حجم الشراء الشهري التقديري",
      taxNumber: "الرقم الضريبي",
      taxOffice: "مكتب الضرائب",
      note: "ملاحظة",
      optional: "اختياري",
      more: "معلومات إضافية عن النشاط والضرائب (اختياري)",
    },
    businessTypes: {
      CAFE: "مقهى / صالة",
      RETAIL: "متجر تجزئة",
      WHOLESALE: "تاجر جملة / وكيل",
      ECOMMERCE: "متجر إلكتروني",
      OTHER: "أخرى",
    },
    groups: {
      "nargile-takimlari": "أطقم النرجيلة",
      luleler: "الرؤوس",
      marpuclar: "اللّيات",
      komurler: "فحم النرجيلة",
      kozlukler: "أدوات إدارة الحرارة",
      siseler: "القواعد الزجاجية",
      malzemeler: "قطع الغيار والمستلزمات",
      "bitkisel-urunler": "المنتجات العشبية",
    },
    volumes: {
      lt10k: "أقل من 10,000 ليرة",
      "10k-50k": "10,000 – 50,000 ليرة",
      "50k-150k": "50,000 – 150,000 ليرة",
      gt150k: "أكثر من 150,000 ليرة",
    },
    choose: "اختر",
    consent: {
      before: "قرأت ",
      link: "إشعار الخصوصية (KVKK)",
      after: " وأوافق على معالجة بياناتي لمراجعة طلبي.",
    },
    submit: "إرسال الطلب",
    sending: "جارٍ الإرسال…",
    problems: {
      required: "املأ هذا الحقل.",
      phone: "أدخل رقم هاتف صحيحاً.",
      email: "أدخل بريداً إلكترونياً صحيحاً.",
      groups: "اختر مجموعة منتجات واحدة على الأقل.",
      taxNumber: "يتكون الرقم الضريبي من 10 أو 11 رقماً.",
      consent: "يرجى تأكيد إشعار الخصوصية للمتابعة.",
      tooMany: "تم إرسال طلبات كثيرة. حاول لاحقاً أو اتصل بنا.",
      failed: "تعذّر إرسال الطلب. حاول مرة أخرى أو اتصل بنا.",
    },
    done: { title: "تم استلام طلبك", text: "سيراجع فريقنا بيانات نشاطك ويتواصل معك قريباً." },
    otherWays: "للاستفسار:",
    call: "الهاتف",
    whatsapp: "واتساب",
    account: { text: "لفتح حساب تجاري مباشرة:", link: "تسجيل الأعمال" },
    footerLink: "البيع بالجملة",
    supply: {
      title: "مستلزمات الشيشة بالجملة للمقاهي والوكلاء",
      paragraphs: [
        "تُلبّى طلبات أطقم الشيشة بالجملة من مخزوننا في إسطنبول: إنتاجنا من Sultan Nargile وLegend Hookah وموديلات Oduman التي نوزّعها. يمكن طلب الأطقم الستانلس والكلاسيكية والروسية والمكتبية وأطقم الحقيبة من الحساب نفسه مع القناني الاحتياطية والرؤوس والحلقات المطاطية والموزّعات.",
        "أما فحم الشيشة بالجملة، فتُعرض أنواع قشر جوز الهند مثل Black Coco's وCoco Pearls وAdya Coco's وOne Nation وBuCoco بمقاسات 26 و27 و28 ملم، في عبوات 1 كغ وكراتين 20 كغ. وتتوفر في الكتالوج أيضًا تجهيزات المقاهي مثل الخراطيم للاستعمال مرة واحدة وأجهزة إدارة الحرارة والمواقد الكهربائية.",
      ],
      linksLabel: "مجموعات المنتجات الأكثر طلبًا بالجملة",
      links: [
        { href: "/nargile-takimlari", label: "أطقم الشيشة" },
        { href: "/komurler", label: "فحم الشيشة" },
        { href: "/luleler", label: "رؤوس الشيشة" },
        { href: "/tek-kullanimlik-marpuclar", label: "خراطيم للاستعمال مرة واحدة" },
        { href: "/kozlukler", label: "أجهزة إدارة الحرارة" },
        { href: "/elektrikli-ocaklar", label: "مواقد الفحم الكهربائية" },
        { href: "/malzemeler", label: "قطع الغيار والمستلزمات" },
      ],
    },
    faqTitle: "البيع بالجملة: أسئلة شائعة",
    faq: [
      {
        q: "كيف أرى أسعار الجملة لأطقم الشيشة؟",
        a: "بعد الموافقة على طلبك تُحدَّد لنشاطك مجموعة أسعار المقهى أو الجملة أو الوكيل. عند تسجيل الدخول تظهر هذه الأسعار في الكتالوج كله، وتطلب من حسابك الإلكتروني.",
      },
      {
        q: "هل توفّرون فحم الشيشة بالجملة؟",
        a: "نعم. يُعرض فحم قشر جوز الهند حسب العلامة ومقاس المكعب في عبوات 1 كغ وكراتين 20 كغ، وتُظهر كل صفحة منتج المقاسات والعبوات المتوفرة في المخزون.",
      },
      {
        q: "ما مجموعات المنتجات المتاحة للمقاهي والوكلاء؟",
        a: "يمكن طلب أطقم الشيشة والرؤوس والخراطيم (ومنها الخراطيم للاستعمال مرة واحدة) وأجهزة إدارة الحرارة والقناني الاحتياطية والمواقد الكهربائية وقطع الغيار مثل الحلقات المطاطية والموزّعات من حساب النشاط التجاري.",
      },
      {
        q: "هل المبيعات بفاتورة، وكيف يتم الشحن؟",
        a: "تُصدر فاتورة كل عملية بيع باسم شركتك. يتم الشحن إلى جميع أنحاء تركيا عبر شركة الشحن المتعاقدة، وتُخطَّط شحنات الكراتين للطلبات الكبيرة مع فريقنا.",
      },
      {
        q: "ما المعلومات المطلوبة للتقديم؟",
        a: "تكفي الحقول الستة الإلزامية في النموذج: اسم النشاط، الشخص المسؤول، الهاتف، البريد الإلكتروني، المدينة ونوع النشاط. أثناء التحقق يتواصل معك فريقنا ويطلب مستندات مثل شهادة التسجيل الضريبي.",
      },
    ],
  },
});
