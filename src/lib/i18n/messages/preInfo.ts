/**
 * What a buyer is told before paying, in words: who pays the shipping fee (the
 * cart and checkout) and the "Ön Bilgilendirme Formu" (Mesafeli Sözleşmeler
 * Yönetmeliği md. 5–8). Kept out of the panel on purpose: every line of the
 * form is one the regulation asks for. lib/preInfo puts them together with the
 * order; the return terms are the agreement's (lib/content/contract, 4–8) and
 * the returns page's (lib/content/iade).
 */

import { CARRIER, COMPANY } from "../../company.ts";
import { defineMessages } from "../messages.ts";

export const preInfoMessages = defineMessages({
  tr: {
    fee: {
      title: "Kargo ücreti",
      freeFrom: (limit: string) => `${limit} ve üzeri siparişlerde kargo ücretsizdir.`,
      below: (limit: string) =>
        `${limit} altı siparişlerde kargo ücreti, ürün desisi ve teslimat mesafesine göre ${CARRIER} tarafından alıcı ödemeli olarak teslimatta tahsil edilir (sipariş tutarına dahil değildir).`,
      /** Above the limit too: the "%50 Kuralı", or a firm's own price list. */
      always: `Bu siparişte kargo ücreti, ürün desisi ve teslimat mesafesine göre ${CARRIER} tarafından alıcı ödemeli olarak teslimatta tahsil edilir (sipariş tutarına dahil değildir).`,
      freight: "Nakliye ambarı ücreti, malı teslim alırken ambara ödenir (sipariş tutarına dahil değildir).",
      free: "Bu siparişte kargo ücretsizdir; teslimatta ayrıca ücret alınmaz.",
    },
    form: {
      title: "Ön Bilgilendirme Formu",
      intro: "Siparişinizi onaylamadan önce bilmeniz gerekenler aşağıdadır.",
      seller: "1. Satıcı",
      buyer: "2. Alıcı ve teslimat",
      goods: "3. Ürünler ve toplam tutar",
      fee: "4. Kargo ücreti",
      delivery: "5. Teslimat ve ödeme",
      withdrawal: "6. Cayma hakkı",
      exceptions: "7. Cayma hakkının kullanılamadığı durumlar",
      complaints: "8. Şikâyet ve uyuşmazlık",
      obligation: "9. Ödeme yükümlülüğü ve yaş sınırı",
      name: "Ad soyad",
      phone: "Telefon",
      email: "E-posta",
      address: "Teslimat adresi",
      receiver: "Teslim alacak kişi",
      invoice: "Fatura",
      missing: "Henüz girilmedi",
      quantity: (n: number) => `${n} adet`,
      code: (sku: string) => `Kod: ${sku}`,
      goodsNote: "Ürünlerin temel özellikleri ürün sayfalarında yer alır. Fiyatlara KDV dahildir.",
      pricesPending: "Sepet tutarı hesaplanıyor; birkaç saniye sonra burada görünür.",
      subtotal: "Ara toplam",
      volumeDiscount: "Sepet indirimi",
      transferDiscount: "Havale/EFT indirimi",
      points: "Sultan Puan",
      shipping: "Kargo",
      shippingFree: "Ücretsiz",
      shippingByReceiver: "Teslimatta alıcı öder",
      total: "Ödenecek toplam (KDV dahil)",
      method: "Teslimat yöntemi",
      time: "Teslim süresi",
      timeText:
        "Siparişiniz, ödemenin onaylanmasından sonra en geç 2 iş günü içinde kargoya verilir. Hafta sonu ve resmî tatilde verilen siparişler izleyen ilk iş günü işleme alınır. Teslimat her durumda 30 günü aşmaz.",
      payment: "Ödeme yöntemi",
      card: "Kredi / Banka Kartı (PayTR). Taksit seçerseniz taksitli toplam, ödeme sayfasında gösterilir.",
      transfer: "Havale / EFT. Tutarı, sipariş onayında gösterilen banka hesabımıza gönderirsiniz.",
      withdrawalText: [
        "Ürünü teslim aldığınız günden itibaren 14 gün içinde, gerekçe göstermeden ve cezai şart ödemeden sözleşmeden cayabilirsiniz.",
        `Bunun için aynı süre içinde ${COMPANY.email} adresine, ${COMPANY.kep} KEP adresine veya merkez adresimize yazılı bildirim göndermeniz yeterlidir. Bildirimden sonra ürünü 14 gün içinde geri gönderirsiniz.`,
        `İade için anlaşmalı taşıyıcımız ${CARRIER}'dur. Ürünü ${CARRIER} ile gönderdiğinizde iade kargo ücreti bize aittir; farklı bir kargo firmasıyla gönderilen iadelerin ücretini siz ödersiniz.`,
        "Ödediğiniz tutar, ürün bize sağlam ulaştıktan sonra 3 iş günü içinde; her durumda ürünü taşıyıcıya teslim ettiğiniz tarihten itibaren en geç 14 gün içinde, ödeme yaptığınız yönteme kesintisiz iade edilir.",
      ],
      exceptionsText: [
        "Tesliminden sonra ambalaj, bant, mühür, paket gibi koruyucu unsurları açılmış olup iadesi sağlık ve hijyen açısından uygun olmayan ürünlerde cayma hakkı kullanılamaz (Mesafeli Sözleşmeler Yönetmeliği md. 15/1-ç).",
        "Nargile takımları, lüleler, marpuçlar ve sipsiler bu kapsamdadır: kullanılmış veya koruyucu ambalajı açılmış olanların iadesi kabul edilmez. Kusurlu veya hasarlı ürünlerdeki yasal haklarınız saklıdır.",
      ],
      complaintsText: [
        "Talep ve şikâyetleriniz için bize yukarıdaki telefon, e-posta veya KEP adresinden ulaşabilirsiniz.",
        "Uyuşmazlık hâlinde, Ticaret Bakanlığı'nın her yıl ilan ettiği parasal sınıra kadar yerleşim yerinizdeki veya alışverişi yaptığınız yerdeki Tüketici Hakem Heyetine başvurabilirsiniz. Bu sınırın üzerinde, dava açmadan önce arabulucuya başvurmak şartıyla Tüketici Mahkemesi yetkilidir.",
      ],
      obligationText: (total: string | null) =>
        total
          ? `Siparişi onayladığınızda ${total} için ödeme yükümlülüğü altına girersiniz.`
          : "Siparişi onayladığınızda ödeme yükümlülüğü altına girersiniz.",
      ageText: "Bu siteden yalnızca 18 yaşını doldurmuş kişiler alışveriş yapabilir.",
      /** Beside the pay button (md. 6/2-a: the rights again, right before paying). */
      short: `Teslimden itibaren 14 gün içinde cayabilir, ürünü ${CARRIER} ile ücretsiz iade edebilirsiniz. Koruyucu ambalajı açılmış hijyenik ürünlerde cayma hakkı kullanılamaz.`,
      /** Above the agreement in its dialog. */
      orderFor: "Bu sözleşmenin konusu olan sipariş",
      translation: "",
      translationLink: "",
    },
  },

  en: {
    fee: {
      title: "Shipping fee",
      freeFrom: (limit: string) => `Shipping is free on orders of ${limit} and over.`,
      below: (limit: string) =>
        `On orders under ${limit}, the shipping fee depends on the product's volumetric weight (desi) and the delivery distance, and is collected from the recipient by ${CARRIER} on delivery (it is not included in the order total).`,
      always: `For this order, the shipping fee depends on the product's volumetric weight (desi) and the delivery distance, and is collected from the recipient by ${CARRIER} on delivery (it is not included in the order total).`,
      freight: "The freight depot's fee is paid to the depot when you collect the goods (it is not included in the order total).",
      free: "Shipping is free for this order; nothing more is charged on delivery.",
    },
    form: {
      title: "Preliminary Information Form",
      intro: "What you need to know before you confirm your order.",
      seller: "1. Seller",
      buyer: "2. Buyer and delivery",
      goods: "3. Products and total amount",
      fee: "4. Shipping fee",
      delivery: "5. Delivery and payment",
      withdrawal: "6. Right of withdrawal",
      exceptions: "7. When the right of withdrawal does not apply",
      complaints: "8. Complaints and disputes",
      obligation: "9. Obligation to pay and age limit",
      name: "Full name",
      phone: "Phone",
      email: "Email",
      address: "Delivery address",
      receiver: "Person receiving the parcel",
      invoice: "Invoice",
      missing: "Not entered yet",
      quantity: (n: number) => `${n} pc${n === 1 ? "" : "s"}`,
      code: (sku: string) => `Code: ${sku}`,
      goodsNote: "The main characteristics of the products are on their product pages. Prices include VAT.",
      pricesPending: "Your cart total is being calculated; it will show here in a few seconds.",
      subtotal: "Subtotal",
      volumeDiscount: "Cart discount",
      transferDiscount: "Bank transfer discount",
      points: "Sultan Puan",
      shipping: "Shipping",
      shippingFree: "Free",
      shippingByReceiver: "Paid by recipient on delivery",
      total: "Total to pay (incl. VAT)",
      method: "Delivery method",
      time: "Delivery time",
      timeText:
        "Your order is handed to the carrier within 2 business days at the latest after payment is confirmed. Orders placed at a weekend or on a public holiday are processed on the next business day. Delivery never takes longer than 30 days.",
      payment: "Payment method",
      card: "Credit / debit card (PayTR). If you choose instalments, the total with instalments is shown on the payment page.",
      transfer: "Bank transfer. You send the amount to our bank account shown on the order confirmation.",
      withdrawalText: [
        "You may withdraw from the agreement within 14 days of the day you receive the product, without giving a reason and without paying a penalty.",
        `To do so, send us written notice within the same period to ${COMPANY.email}, to our registered e-mail (KEP) ${COMPANY.kep} or to our head office address. You then send the product back within 14 days of your notice.`,
        `Our contracted carrier for returns is ${CARRIER}. When you send the product with ${CARRIER}, we pay for the return; if you use another carrier, you pay its fee.`,
        "The amount you paid is refunded in full to your payment method within 3 business days after the product reaches us undamaged, and in any case within 14 days of the date you hand it to the carrier.",
      ],
      exceptionsText: [
        "The right of withdrawal does not apply to products whose protective elements, such as packaging, tape, seal or wrapping, have been opened after delivery and whose return is unsuitable for health and hygiene reasons (Regulation on Distance Contracts, art. 15/1-ç).",
        "Hookah sets, bowls, hoses and mouthpieces are among these: items that have been used, or whose protective packaging has been opened, are not accepted for return. Your legal rights for defective or damaged products are reserved.",
      ],
      complaintsText: [
        "For requests and complaints you can reach us at the phone number, email or KEP address above.",
        "In a dispute you may apply to the Consumer Arbitration Committee where you live or where you made the purchase, up to the value announced each year by the Ministry of Trade. Above that value the Consumer Court is competent, provided that a mediator is applied to before suing.",
      ],
      obligationText: (total: string | null) =>
        total
          ? `By confirming the order you take on an obligation to pay ${total}.`
          : "By confirming the order you take on an obligation to pay.",
      ageText: "Only persons aged 18 or over may shop on this site.",
      short: `You may withdraw within 14 days of delivery and return the product free of charge with ${CARRIER}. The right does not apply to hygiene products whose protective packaging has been opened.`,
      orderFor: "The order this agreement is about",
      translation: "The agreement is in Turkish, which is the legally binding text.",
      translationLink: "Read the English translation",
    },
  },

  ar: {
    fee: {
      title: "رسوم الشحن",
      freeFrom: (limit: string) => `الشحن مجاني للطلبات بقيمة ${limit} فأكثر.`,
      below: (limit: string) =>
        `في الطلبات التي تقل عن ${limit} تُحتسب رسوم الشحن بحسب الوزن الحجمي للمنتج (desi) ومسافة التوصيل، وتُحصّلها شركة ${CARRIER} من المستلم عند التسليم (غير مشمولة في مبلغ الطلب).`,
      always: `في هذا الطلب تُحتسب رسوم الشحن بحسب الوزن الحجمي للمنتج (desi) ومسافة التوصيل، وتُحصّلها شركة ${CARRIER} من المستلم عند التسليم (غير مشمولة في مبلغ الطلب).`,
      freight: "تُدفع رسوم مستودع الشحن للمستودع عند استلام البضاعة (غير مشمولة في مبلغ الطلب).",
      free: "الشحن مجاني لهذا الطلب، ولا تُحصَّل أي رسوم إضافية عند التسليم.",
    },
    form: {
      title: "نموذج المعلومات المسبقة",
      intro: "فيما يلي ما ينبغي معرفته قبل تأكيد طلبك.",
      seller: "1. البائع",
      buyer: "2. المشتري والتوصيل",
      goods: "3. المنتجات والمبلغ الإجمالي",
      fee: "4. رسوم الشحن",
      delivery: "5. التوصيل والدفع",
      withdrawal: "6. حق العدول",
      exceptions: "7. الحالات التي لا يُستخدم فيها حق العدول",
      complaints: "8. الشكاوى والنزاعات",
      obligation: "9. الالتزام بالدفع والحد الأدنى للسن",
      name: "الاسم الكامل",
      phone: "الهاتف",
      email: "البريد الإلكتروني",
      address: "عنوان التوصيل",
      receiver: "الشخص المستلم",
      invoice: "الفاتورة",
      missing: "لم يُدخل بعد",
      quantity: (n: number) => `الكمية: ${n}`,
      code: (sku: string) => `الرمز: ${sku}`,
      goodsNote: "الخصائص الأساسية للمنتجات موضّحة في صفحاتها. الأسعار شاملة ضريبة القيمة المضافة.",
      pricesPending: "يجري حساب إجمالي السلة، وسيظهر هنا بعد بضع ثوانٍ.",
      subtotal: "المجموع الفرعي",
      volumeDiscount: "خصم السلة",
      transferDiscount: "خصم التحويل البنكي",
      points: "Sultan Puan",
      shipping: "الشحن",
      shippingFree: "مجاني",
      shippingByReceiver: "يدفعه المستلم عند التسليم",
      total: "المبلغ المستحق (شامل الضريبة)",
      method: "طريقة التوصيل",
      time: "مدة التسليم",
      timeText:
        "يُسلَّم طلبك إلى شركة الشحن خلال يومَي عمل كحد أقصى بعد تأكيد الدفع. وتُعالَج الطلبات المقدَّمة في عطلة نهاية الأسبوع أو العطل الرسمية في أول يوم عمل يليها. ولا تتجاوز مدة التسليم 30 يومًا في أي حال.",
      payment: "طريقة الدفع",
      card: "بطاقة ائتمان / خصم مباشر (PayTR). عند اختيار التقسيط يظهر المبلغ الإجمالي مع الأقساط في صفحة الدفع.",
      transfer: "تحويل بنكي. تُحوّل المبلغ إلى حسابنا البنكي الظاهر في صفحة تأكيد الطلب.",
      withdrawalText: [
        "يمكنك العدول عن العقد خلال 14 يومًا من يوم استلام المنتج، دون إبداء سبب ودون دفع أي شرط جزائي.",
        `يكفي أن ترسل إلينا إشعارًا كتابيًا خلال المدة نفسها إلى ${COMPANY.email} أو إلى بريدنا المسجّل (KEP) ${COMPANY.kep} أو إلى عنوان مقرنا الرئيسي، ثم تعيد المنتج خلال 14 يومًا من الإشعار.`,
        `شركة الشحن المتعاقدة معنا للإرجاع هي ${CARRIER}. عند إرسال المنتج عبر ${CARRIER} نتحمّل نحن رسوم شحن الإرجاع، أما عند استخدام شركة أخرى فتدفع أنت رسومها.`,
        "يُردّ المبلغ المدفوع كاملًا إلى وسيلة الدفع نفسها خلال 3 أيام عمل بعد وصول المنتج إلينا سليمًا، وفي جميع الأحوال خلال 14 يومًا من تاريخ تسليمك المنتج إلى شركة الشحن.",
      ],
      exceptionsText: [
        "لا يُستخدم حق العدول في المنتجات التي فُتحت عناصرها الواقية، مثل العبوة أو الشريط اللاصق أو الختم أو الغلاف، بعد التسليم ولا يناسب إرجاعها من ناحية الصحة والنظافة (المادة 15/1-ç من لائحة العقود المبرمة عن بعد).",
        "تشمل هذه المنتجات أطقم الشيشة والرؤوس والليّات والمباسم: لا يُقبل إرجاع ما استُخدم منها أو فُتحت عبوته الواقية. وتبقى حقوقك القانونية في المنتجات المعيبة أو التالفة محفوظة.",
      ],
      complaintsText: [
        "للطلبات والشكاوى يمكنك التواصل معنا عبر الهاتف أو البريد الإلكتروني أو عنوان KEP المذكورة أعلاه.",
        "في حال النزاع يمكنك التقدّم إلى هيئة تحكيم المستهلك في مكان إقامتك أو في مكان الشراء حتى القيمة التي تعلنها وزارة التجارة سنويًا. وفوق هذه القيمة تختص محكمة المستهلك بشرط اللجوء إلى وسيط قبل رفع الدعوى.",
      ],
      obligationText: (total: string | null) =>
        total ? `بتأكيد الطلب تلتزم بدفع ${total}.` : "بتأكيد الطلب تلتزم بالدفع.",
      ageText: "لا يجوز التسوق من هذا الموقع إلا لمن أتمّ 18 عامًا.",
      short: `يمكنك العدول خلال 14 يومًا من التسليم وإرجاع المنتج مجانًا عبر ${CARRIER}. ولا يُستخدم هذا الحق في المنتجات الصحية التي فُتحت عبوتها الواقية.`,
      orderFor: "الطلب موضوع هذا العقد",
      translation: "نص العقد باللغة التركية، وهو النص الملزم قانونيًا.",
      translationLink: "اقرأ الترجمة العربية",
    },
  },
});

export type PreInfoWords = (typeof preInfoMessages)["tr"];
