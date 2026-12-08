import { defineMessages } from "@/lib/i18n/messages";

/** Müşteri yorumları: the product page's section, the form, the signed link's page (/yorum). */
export const reviewMessages = defineMessages<{
  heading: string;
  summary: (average: string, count: number) => string;
  outOf: (average: string) => string;
  verified: string;
  shopReply: string;
  none: string;
  write: string;
  rating: string;
  ratingLabels: [string, string, string, string, string];
  comment: string;
  commentHint: string;
  name: string;
  nameHint: string;
  submit: string;
  sending: string;
  thanks: string;
  signIn: string;
  signInLink: string;
  problems: { rating: string; comment: string; failed: string; tooMany: string };
  link: {
    title: string;
    intro: (order: string) => string;
    invalid: string;
    reviewed: string;
    allDone: string;
  };
}>({
  tr: {
    heading: "Müşteri Yorumları",
    summary: (average, count) => `${average} · ${count} yorum`,
    outOf: (average) => `5 üzerinden ${average}`,
    verified: "Doğrulanmış alıcı",
    shopReply: "Mağaza yanıtı",
    none: "Bu ürün için henüz onaylanmış yorum yok.",
    write: "Yorum Yaz",
    rating: "Puanınız",
    ratingLabels: ["Çok kötü", "Kötü", "Orta", "İyi", "Çok iyi"],
    comment: "Yorumunuz",
    commentHint: "En az 10 karakter. Ürünün kalitesi, paketleme ve teslimat hakkında yazabilirsiniz.",
    name: "Görünecek adınız",
    nameHint: "Boş bırakırsanız adınızın baş harfiyle gösterilir (ör. Ahmet Y.).",
    submit: "Yorumu gönder",
    sending: "Gönderiliyor…",
    thanks: "Teşekkürler! Yorumunuz incelendikten sonra yayınlanacak.",
    signIn: "Yorum yazmak için giriş yapın. Siparişinizi teslim aldıysanız size gönderilen yorum bağlantısını da kullanabilirsiniz.",
    signInLink: "Giriş yap",
    problems: {
      rating: "Bir puan seçin.",
      comment: "Yorum en az 10, en çok 2000 karakter olmalı.",
      failed: "Yorum gönderilemedi. Lütfen tekrar deneyin.",
      tooMany: "Çok fazla yorum gönderildi. Lütfen daha sonra tekrar deneyin.",
    },
    link: {
      title: "Siparişinizi Değerlendirin",
      intro: (order) => `${order} numaralı siparişinizdeki ürünleri puanlayabilirsiniz. Yorumlarınız incelendikten sonra "Doğrulanmış alıcı" etiketiyle yayınlanır.`,
      invalid: "Bu yorum bağlantısı geçersiz ya da siparişiniz henüz teslim edilmedi.",
      reviewed: "Değerlendirildi",
      allDone: "Bu siparişteki tüm ürünleri değerlendirdiniz. Teşekkür ederiz!",
    },
  },
  en: {
    heading: "Customer reviews",
    summary: (average, count) => `${average} · ${count} ${count === 1 ? "review" : "reviews"}`,
    outOf: (average) => `${average} out of 5`,
    verified: "Verified buyer",
    shopReply: "Reply from the shop",
    none: "No approved reviews for this product yet.",
    write: "Write a review",
    rating: "Your rating",
    ratingLabels: ["Very poor", "Poor", "Average", "Good", "Very good"],
    comment: "Your review",
    commentHint: "At least 10 characters: quality, packaging, delivery.",
    name: "Name to show",
    nameHint: "Left empty, your first name and initial are shown (e.g. Ahmet Y.).",
    submit: "Send review",
    sending: "Sending…",
    thanks: "Thank you! Your review will appear once it has been checked.",
    signIn: "Sign in to write a review. If your order has been delivered, you can also use the review link we sent you.",
    signInLink: "Sign in",
    problems: {
      rating: "Choose a rating.",
      comment: "A review has 10 to 2000 characters.",
      failed: "The review could not be sent. Please try again.",
      tooMany: "Too many reviews were sent. Please try again later.",
    },
    link: {
      title: "Review your order",
      intro: (order) => `Rate the products of order ${order}. Your reviews appear with a "Verified buyer" label once checked.`,
      invalid: "This review link is not valid, or the order has not been delivered yet.",
      reviewed: "Reviewed",
      allDone: "You have reviewed every product of this order. Thank you!",
    },
  },
  ar: {
    heading: "آراء العملاء",
    summary: (average, count) => `${average} · ${count} تقييم`,
    outOf: (average) => `${average} من 5`,
    verified: "مشترٍ موثّق",
    shopReply: "رد المتجر",
    none: "لا توجد تقييمات معتمدة لهذا المنتج بعد.",
    write: "اكتب تقييمًا",
    rating: "تقييمك",
    ratingLabels: ["سيئ جدًا", "سيئ", "متوسط", "جيد", "جيد جدًا"],
    comment: "رأيك",
    commentHint: "10 أحرف على الأقل: الجودة والتغليف والتوصيل.",
    name: "الاسم الظاهر",
    nameHint: "إن تركته فارغًا يظهر اسمك الأول والحرف الأول من اسم العائلة.",
    submit: "إرسال التقييم",
    sending: "جارٍ الإرسال…",
    thanks: "شكرًا! سيُنشر تقييمك بعد مراجعته.",
    signIn: "سجّل الدخول لكتابة تقييم. إن تسلّمت طلبك يمكنك أيضًا استخدام رابط التقييم المرسل إليك.",
    signInLink: "تسجيل الدخول",
    problems: {
      rating: "اختر تقييمًا.",
      comment: "يجب أن يكون التقييم بين 10 و2000 حرف.",
      failed: "تعذّر إرسال التقييم. حاول مرة أخرى.",
      tooMany: "تم إرسال تقييمات كثيرة. حاول لاحقًا.",
    },
    link: {
      title: "قيّم طلبك",
      intro: (order) => `يمكنك تقييم منتجات الطلب ${order}. تُنشر تقييماتك بعلامة "مشترٍ موثّق" بعد مراجعتها.`,
      invalid: "رابط التقييم غير صالح أو لم يُسلَّم الطلب بعد.",
      reviewed: "تم التقييم",
      allDone: "قيّمت جميع منتجات هذا الطلب. شكرًا لك!",
    },
  },
});
