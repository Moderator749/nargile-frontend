/**
 * The three "Bilgi Sayfaları", as the shop wrote them in Word.
 *
 * Generated from the client's .docx files (`üyelik ve kullanım şartları`,
 * `kargo ve teslimat`, `mesafeli satış`) and kept verbatim: a legal text is
 * published as it was given, so a correction belongs in the source document
 * and then here, never here alone. Only the structure was read from Word —
 * numbered section titles become headings, Word lists stay lists.
 * (October 2026, approved by the shop: the "[Sitenizin Adresi]" placeholder
 * became nargilemalzemesi.com, and "Kurunması", "HAK AND" and "ÜYELİ" were
 * corrected — the Word files should carry the same. December 2026, asked for
 * by the shop: the seller's details come from lib/company, and the shipping fee
 * below the free limit is said the way checkout says it. The distance sales
 * agreement stands in a file of its own, lib/content/contract.)
 *
 * The English and Arabic copies (lib/content/bilgi.en, bilgi.ar) are courtesy
 * translations of these, block for block under the same slugs, each opening
 * with a "notice" that the Turkish is the binding text. Read them through
 * `bilgiDocuments(locale)`; `BILGI_DOCUMENTS` stays the Turkish.
 */

import { BILGI_DOCUMENTS_AR, PERKS_PAGE_AR } from "@/lib/content/bilgi.ar";
import { BILGI_DOCUMENTS_EN, PERKS_PAGE_EN } from "@/lib/content/bilgi.en";
import { CONTRACT_DOCUMENT } from "@/lib/content/contract";
import { RETURNS_DOCUMENT, RETURNS_DOCUMENT_AR, RETURNS_DOCUMENT_EN } from "@/lib/content/iade";
import type { Locale } from "@/lib/i18n/config";

export const BILGI_HREF = "/bilgi";

export type BilgiBlock =
  | { type: "h2" | "h3" | "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  /** A translation's opening line: the Turkish text is the binding one. */
  | { type: "notice"; text: string };

export interface BilgiDocument {
  slug: string;
  /** The title the site shows; the Word heading is kept in `sourceTitle`. */
  title: string;
  sourceTitle: string;
  description: string;
  blocks: BilgiBlock[];
}

export const bilgiHref = (doc: Pick<BilgiDocument, "slug">) => `${BILGI_HREF}/${doc.slug}`;

/**
 * "Ayrıcalıklar ve Avantajlar": listed with the Bilgi Sayfaları (the footer's
 * column, /bilgi, the sitemap) but not one of the Word documents below — its
 * own page, stating the shop's live rules (see its route).
 */
export const PERKS_PAGE = {
  title: "Ayrıcalıklar ve Avantajlar",
  href: `${BILGI_HREF}/ayricaliklar-ve-avantajlar`,
  description:
    "Ücretsiz kargo, İstanbul içi aynı gün kurye, taksit, sepet ve havale indirimleri, SultanPuan ve KumbaraPuan: bireysel alışverişlerinizdeki tüm ayrıcalıklar.",
};

/** The shop's Word documents, verbatim. */
const WORD_DOCUMENTS: BilgiDocument[] = [
  {
    slug: "uyelik-ve-kullanim-sartlari",
    title: "Üyelik ve Kullanım Şartları",
    sourceTitle: "ÜYELİK ve KULLANIM ŞARTLARI",
    description:
      "Sultan Nargile üyelik ve kullanım şartları: yaş sınırı, telif hakları, hesap güvenliği, fiyatlandırma ve sorumluluğun sınırlandırılması.",
    blocks: [
      {
        type: "h2",
        text: "1. TARAFLAR VE KAPSAM",
      },
      {
        type: "p",
        text: 'Bu internet sitesini (nargilemalzemesi.com) ziyaret eden, üye olan veya sitedeki hizmetlerden yararlanan tüm kullanıcılar, işbu "Kullanım Şartları"nda yer alan tüm maddeleri peşinen okumuş, anlamış ve onaylamış sayılır. Eğer bu şartları kabul etmiyorsanız, lütfen siteyi kullanmayı sonlandırınız.',
      },
      {
        type: "h2",
        text: "2. YAŞ SINIRLAMASI VE YASAL UYARI",
      },
      {
        type: "p",
        text: "2.1. Sitemizde satışı yapılan nargile takımları ve tütün mamullerine ait aksesuarlar, yasal düzenlemeler gereği yalnızca yetişkinlerin kullanımına yöneliktir.",
      },
      {
        type: "p",
        text: "2.2. Sitemize üye olmak ve alışveriş yapmak için 18 yaşını doldurmuş olmak zorunludur. Alıcı, sisteme kayıt olurken verdiği doğum tarihi ve kimlik bilgilerinin doğruluğunu yasal olarak taahhüt eder. Yanıltıcı beyanlardan doğacak tüm hukuki sorumluluk kullanıcıya aittir.",
      },
      {
        type: "h2",
        text: "3. FİKRİ VE SINAİ MÜLKİYET HAKLARI (TELİF HAKLARI)",
      },
      {
        type: "p",
        text: "Sitede yer alan tüm tasarımlar, metinler, ürün görselleri, videolar, logolar, grafikler ve yazılımlar firmamıza ait olup, fikri ve sınai mülkiyet hukuku kapsamında korunmaktadır. Firmamızın yazılı izni olmaksızın site içeriğinin kısmen veya tamamen kopyalanması, başka mecralarda yayınlanması, ticari amaçla kullanılması veya değiştirilmesi kesinlikle yasaktır. Tespiti halinde yasal işlem başlatılacaktır.",
      },
      {
        type: "h2",
        text: "4. KULLANIM VE HESAP GÜVENLİĞİ",
      },
      {
        type: "p",
        text: "4.1. Üyeler, sitemize kayıt olurken belirledikleri şifrelerin güvenliğinden kendileri sorumludur. Şifrenin üçüncü kişilerle paylaşılması veya yetkisiz kullanımı nedeniyle doğabilecek zararlardan firmamız sorumlu tutulamaz.",
      },
      {
        type: "p",
        text: "4.2. Kullanıcılar, siteyi kullanırken genel ahlaka, kamu düzenine ve Türkiye Cumhuriyeti kanunlarına aykırı davranışlarda bulunamazlar. Sitenin güvenliğini tehdit edecek, yazılımsal olarak işleyişini engelleyecek veya diğer kullanıcılara zarar verecek (virüs, bot, spam vb.) faaliyetlerde bulunulması yasaktır.",
      },
      {
        type: "h2",
        text: "5. HİZMET DEĞİŞİKLİKLERİ VE FİYATLANDIRMA",
      },
      {
        type: "p",
        text: "Firmamız; sitemizde yer alan ürün çeşitliliğini, ürün fiyatlarını, stok durumlarını, kargo şartlarını ve işbu Kullanım Şartları metnini, önceden haber vermeksizin dilediği zaman değiştirme, güncelleme veya yayından kaldırma hakkını saklı tutar. Güncel şartlar sitede yayınlandığı an yürürlüğe girer.",
      },
      {
        type: "h2",
        text: "6. SORUMLULUĞUN SINIRLANDIRILMASI",
      },
      {
        type: "p",
        text: "Sitenin kullanımından, siber saldırılardan, internet kesintilerinden veya kullanıcının hatalı işlem yapmasından kaynaklanabilecek veri kayıpları, donanımsal zararlar veya kar mahrumiyetlerinden firmamız yasal olarak sorumlu tutulamaz.",
      },
      {
        type: "h2",
        text: "7. YÜRÜRLÜK VE DEĞİŞİKLİKLER",
      },
      {
        type: "p",
        text: "İşbu Kullanım Şartları, kullanıcının siteye girdiği veya üye olduğu andan itibaren süresiz olarak yürürlüğe girer. Firmamız, gerekli gördüğü durumlarda bu sözleşme maddelerinde tek taraflı değişiklik yapabilir.",
      },
    ],
  },
  {
    slug: "kargo-ve-teslimat",
    title: "Kargo ve Teslimat Şartları",
    sourceTitle: "KARGO VE TESLİMAT ŞARTLARI",
    description:
      "Sultan Nargile kargo ve teslimat şartları: kargoya teslim süresi, ücretsiz kargo limiti, iade gönderileri ve hasar tespit tutanağı.",
    blocks: [
      {
        type: "ol",
        items: [
          "Siparişleriniz en geç 2 iş günü içerisinde kargoya teslim edilir. Hafta sonu verilen siparişler ise pazartesi günü işleme alınarak kargolanır.",
          "Mağazamızda ücretsiz kargo alt limiti uygulanmaktadır: limit ve üzeri siparişlerde kargo ücretsizdir. Güncel limiti ve siparişinizin ücretsiz kargo kapsamına girip girmediğini ürün sayfasında veya sepetinizde görebilirsiniz.",
          "Limit altında kalan siparişlerde kargo ücreti alıcıya aittir: ürün desisi ve teslimat mesafesine göre Yurtiçi Kargo tarafından alıcı ödemeli olarak teslimatta tahsil edilir ve sipariş tutarına dahil değildir.",
          "Siparişiniz kargoya teslim edildiğinde, tarafınıza e-posta veya SMS yoluyla bilgilendirme yapılacaktır.",
          "Adres bilgilerinin hatalı girmesi veya müşterinin ürünü teslim almaması nedeniyle kargonun geri dönmesi durumunda siparişiniz iptal edilebilir ya da müşterinin talebi doğrultusunda ikinci gönderim alıcı ödemeli kargo ile gerçekleştirilebilir. Tüketici mevzuatı gereği yasal cayma hakkı kapsamında iptal edilen siparişlerde para iadesi kesintisiz olarak yapılır.",
          "Firmamız, ürünlerinizi hasar görmeyecek şekilde özenle paketler ve sağlam bir şekilde teslim edilmesini garanti eder.",
          "Olası bir iade veya değişim talebinde; ürünü orijinal kutusuyla, hasar görmeyecek ve kırılmayacak şekilde özenle paketleyerek firmamıza sağlam bir şekilde ulaştırması müşterinin sorumluluğundadır.",
          "Kargo teslimatı sırasında üründe açıkça görülebilen hasar/kırık bulunması halinde, alıcı kargo görevlisine 'Hasar Tespit Tutanağı' tutturmakla yükümlüdür. Ürünün teslim alınmasından sonra fark edilen gizli hasar durumlarında ise hasar tespitinin ve görsel kanıtların (fotoğraf/video), teslim tarihinden itibaren en geç 3 gün içinde firmamıza yazılı olarak (e-posta/destek talebi) bildirilmesi zorunludur. Bu sürenin aşılması halinde sorumluluk firmamıza ait olmayacaktır.",
        ],
      },
    ],
  },
  CONTRACT_DOCUMENT,
];

/**
 * The Bilgi documents in Turkish: the Word documents, then the return policy
 * page (lib/content/iade), a plain-words summary of the agreement's return terms.
 */
export const BILGI_DOCUMENTS: BilgiDocument[] = [...WORD_DOCUMENTS, RETURNS_DOCUMENT];

const DOCUMENTS: Record<Locale, BilgiDocument[]> = {
  tr: BILGI_DOCUMENTS,
  en: [...BILGI_DOCUMENTS_EN, RETURNS_DOCUMENT_EN],
  ar: [...BILGI_DOCUMENTS_AR, RETURNS_DOCUMENT_AR],
};

/** The Bilgi documents in a language, in the Turkish order. */
export const bilgiDocuments = (locale: Locale): BilgiDocument[] => DOCUMENTS[locale];

/** One document by its (Turkish) slug, in a language. */
export const bilgiDocument = (slug: string, locale: Locale): BilgiDocument | undefined =>
  DOCUMENTS[locale].find((doc) => doc.slug === slug);

/** `PERKS_PAGE` with its title and description in a language; the address stays. */
export function perksPage(locale: Locale): typeof PERKS_PAGE {
  if (locale === "en") return { ...PERKS_PAGE, ...PERKS_PAGE_EN };
  if (locale === "ar") return { ...PERKS_PAGE, ...PERKS_PAGE_AR };
  return PERKS_PAGE;
}
