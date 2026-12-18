/**
 * Verified brand profile for El Colonia (sourced from https://elcolonia.in/
 * and public Indian corporate registry listings — checked 2026-12-19).
 *
 * Items that could not be verified on the live website are explicitly listed
 * in `UNCONFIRMED_BUSINESS_ITEMS` and must never be fabricated by the AI
 * assistant or automation copy before the owner confirms them.
 */

export const EL_COLONIA_BRAND = {
  appName: "El Colonia — Commerce CRM",
  brandName: "ELCOLONIA",
  displayName: "El Colonia",
  legalName: "Elcolonia Shan Private Limited",
  tagline: "Exquisite Indian Jewellery & Attars",
  website: "https://elcolonia.in/",
  phoneDisplay: "+91 7042401872",
  phoneE164: "+917042401872",
  whatsappNumber: "+91 7042401872",
  email: "proelcolonia@gmail.com",
  supportHours: "24/7 (listed on website)",
  address:
    "House No. 69, 1st Floor, Block E-3, JJ Colony, Sultanpuri (Near Gurudwara), Nangloi, North West Delhi, Delhi 110041, India",
  currency: "INR",
  currencySymbol: "₹",
  locale: "en-IN",
  socials: {
    instagram: "https://www.instagram.com/elcoloniawith__life/",
    youtube: "https://www.youtube.com/@elcoloniawithlife",
    pinterest: "https://in.pinterest.com/elcolonia_withlife",
  },
  palette: {
    primary: "#a67c2e",
    gold: "#b78935",
    goldDark: "#8c6325",
    goldLight: "#dfbd76",
    cream: "#fbf4e9",
    espresso: "#18130e",
    ink: "#2a2218",
    muted: "#6b6258",
  },
  /** Active coupon banners verified on https://elcolonia.in/ homepage */
  publishedCoupons: [
    {
      code: "BUMPER10",
      summary: "10% off up to ₹150 on orders above ₹1,299",
      minOrderInr: 1299,
    },
    {
      code: "SUPER15",
      summary: "15% off up to ₹300 on orders above ₹2,149",
      minOrderInr: 2149,
    },
  ],
  productCategories: [
    "Earrings",
    "Rings",
    "Necklace Sets",
    "Bangle & Bracelet",
    "Attar",
    "Mangalsutra",
    "Jewellery Sets",
  ] as const,
  collections: [
    "Festive Jewellery",
    "Wedding Jewellery",
    "Gifts and Accessories",
    "Statement Jewellery",
    "Saree Accessories",
    "New Arrivals",
    "Best Sellers",
  ] as const,
  verifiedFacts: [
    "El Colonia offers traditional and contemporary Indian fashion jewellery and non-alcoholic signature attars.",
    "Pan-India delivery is stated on the website (exact dispatch and transit timelines require owner confirmation).",
    "Free shipping is advertised on the homepage banner (exact minimum order threshold and COD policy require confirmation).",
    "Active published coupon codes on the website: BUMPER10 (10% off up to ₹150, min ₹1,299) and SUPER15 (15% off up to ₹300, min ₹2,149).",
    "Listed support channels: Call/WhatsApp +91 7042401872 and email proelcolonia@gmail.com (listed as 24/7).",
    "Registered/store address is in Sultanpuri, North West Delhi, Delhi 110041, India.",
    "Attars (Blossom Signature Attar, Golden Aura Attar) are described as 10 ml, non-alcoholic, and suitable for all skin types.",
  ],
  unconfirmedBusinessItems: [
    "Exact dispatch SLA, shipping courier partners (e.g., Shiprocket / Delhivery), and COD availability/charges.",
    "Return, replacement, exchange window, and refund processing timeline (no standalone policy page linked on homepage).",
    "Privacy Policy & Terms of Service text (required for Meta WhatsApp Business verification & WooCommerce checkout).",
    "Exact GSTIN, invoice numbering format, and registered business display name for WhatsApp Business Profile.",
    "Whether the current static Cloudflare storefront will migrate to WordPress + WooCommerce on elcolonia.in or a subdomain.",
    "Official high-resolution SVG/transparent PNG logo file (live site serves assets/brand/logo.webp).",
    "Final jewellery care instructions, plating warranty, and skin-allergy disclaimers.",
    "Official Meta WhatsApp Business Account (WABA) number and approved template categories/budget.",
    "Payment gateway choice for the redesigned WooCommerce store (e.g., Razorpay, Cashfree, PhonePe, COD).",
    "Customer opt-in wording at checkout and marketing frequency preferences.",
  ],
} as const;

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
