/** The words around the shop's official details (lib/company): the footer, /magazalar, the legal pages. */

import { defineMessages } from "../messages.ts";

export const companyMessages = defineMessages({
  tr: {
    /** "İletişim" is the heading the law looks for (e-ticaret yönetmeliği md. 5). */
    heading: "İletişim ve Şirket Bilgileri",
    /** Law 4207 and the shop's own rule: said, not advertised. */
    adults:
      "Bu sitedeki nargile takımları ve aksesuarları yalnızca yetişkinler içindir; 18 yaşından küçüklere satış yapılmaz.",
  },
  en: {
    heading: "Contact and Company Details",
    adults: "The hookah sets and accessories on this site are for adults only; we do not sell to anyone under 18.",
  },
  ar: {
    heading: "معلومات الاتصال والشركة",
    adults: "أطقم الشيشة وملحقاتها في هذا الموقع مخصّصة للبالغين فقط، ولا نبيع لمن هم دون 18 عامًا.",
  },
});
