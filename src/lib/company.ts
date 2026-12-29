/**
 * The shop's official identity ("künye"), as it is registered.
 *
 * This is the only place it is written. The footer, /magazalar, the Bilgi pages
 * in all three languages, the pre-contract form at checkout and the "[…]" marks
 * in the panel's legal texts all read it from here, so a new address or number
 * is one edit (company.test.mjs keeps it that way).
 *
 * The law asks for these on the home page under "İletişim" (Elektronik
 * Ticarette Hizmet Sağlayıcı ve Aracı Hizmet Sağlayıcılar Hakkında Yönetmelik
 * md. 5) and before every order (Mesafeli Sözleşmeler Yönetmeliği md. 5).
 *
 * The central registration number is left out on purpose (the owner's decision,
 * December 2026): a sole trader's begins with the owner's identity number.
 */

import type { Locale } from "./i18n/config";

export const COMPANY = {
  title: "Pınar Kuş - Sultan Nargile",
  taxOffice: "Kocasinan Vergi Dairesi",
  taxNumber: "5980781207",
  /** The professional chamber the shop is a member of. */
  chamber: "İstanbul Ticaret Odası (İTO)",
  /** Kayıtlı elektronik posta: the registered address for formal notices. */
  kep: "pinar.kus@hs01.kep.tr",
  /** Head office, and where formal notices go. */
  address: "Soğanlı Mah., Site Sk. No:5/A, 34180 Bahçelievler / İstanbul",
  phone: "0212 553 05 92",
  email: "destek@nargilemalzemesi.com",
} as const;

/** The carrier the shop has its agreement with: deliveries, and free returns. */
export const CARRIER = "Yurtiçi Kargo";

export type CompanyLineKey = "title" | "tax" | "chamber" | "kep" | "address" | "phone" | "email";

const LABELS: Record<Locale, Record<CompanyLineKey, string>> = {
  tr: {
    title: "Ticaret Ünvanı",
    tax: "Vergi Dairesi / VKN",
    chamber: "Meslek Odası",
    kep: "KEP Adresi",
    address: "Merkez / Tebligat Adresi",
    phone: "Telefon",
    email: "E-posta",
  },
  en: {
    title: "Trade Name",
    tax: "Tax Office / Tax No",
    chamber: "Chamber of Commerce",
    kep: "Registered E-mail (KEP)",
    address: "Head Office / Address for Notices",
    phone: "Phone",
    email: "Email",
  },
  ar: {
    title: "الاسم التجاري",
    tax: "الدائرة الضريبية / الرقم الضريبي",
    chamber: "الغرفة التجارية",
    kep: "البريد الإلكتروني المسجّل (KEP)",
    address: "المقر الرئيسي / عنوان التبليغات",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
  },
};

export interface CompanyLine {
  key: CompanyLineKey;
  label: string;
  value: string;
}

/** The identity line by line, in the order the shop lists it, labels in a language. */
export function companyLines(locale: Locale): CompanyLine[] {
  const values: Record<CompanyLineKey, string> = {
    title: COMPANY.title,
    tax: `${COMPANY.taxOffice} / ${COMPANY.taxNumber}`,
    chamber: COMPANY.chamber,
    kep: COMPANY.kep,
    address: COMPANY.address,
    phone: COMPANY.phone,
    email: COMPANY.email,
  };
  return (Object.keys(values) as CompanyLineKey[]).map((key) => ({ key, label: LABELS[locale][key], value: values[key] }));
}

/** The same as sentences for a legal text: "Ticaret Ünvanı: Pınar Kuş - Sultan Nargile". */
export const companySentences = (locale: Locale): string[] =>
  companyLines(locale).map(({ label, value }) => `${label}: ${value}`);

/**
 * The marks a legal text in the panel ("Yasal Metinler") can use; each is
 * replaced by the official detail wherever the text is shown.
 */
export const COMPANY_MARKS: Record<string, string> = {
  "[Firma unvanı]": COMPANY.title,
  "[Vergi dairesi]": COMPANY.taxOffice,
  "[Vergi no]": COMPANY.taxNumber,
  "[Meslek odası]": COMPANY.chamber,
  "[KEP]": COMPANY.kep,
  "[Adres]": COMPANY.address,
  "[Telefon]": COMPANY.phone,
  "[E-posta]": COMPANY.email,
};

/** A legal text with its marks filled in. The values hold nothing HTML would read as markup. */
export const fillCompany = (text: string): string =>
  Object.entries(COMPANY_MARKS).reduce((filled, [mark, value]) => filled.replaceAll(mark, value), text);
