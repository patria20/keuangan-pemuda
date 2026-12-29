/**
 * Centralized Institutional Brand Identity Configuration
 * Source of truth for congregation naming, logos, reports, Telegram AI, and metadata.
 */

export const CHURCH_BRAND = {
  /** Official congregation name (subject to final owner confirmation against church records) */
  officialName: "Jemaat GMIM Bukit Hermon Kinaleosan",
  officialNameUpper: "JEMAAT GMIM BUKIT HERMON KINALEOSAN",
  shortName: "GMIM Bukit Hermon",
  regionName: "WILAYAH BITUNG 8/VIII",
  ministryName: "Komisi Pelayanan Pemuda Jemaat",
  synodName: "Gereja Masehi Injili di Minahasa",
  /** Flexible institutional fields — can be updated via Pengaturan without editing source code */
  defaults: {
    address: "",
    pastorName: "",
    secretaryName: "",
    youthChairName: "",
    youthTreasurerName: "",
  },
  appName: "Pemuda GMIM Finance",
  botName: "GMIM FINANCE AI",
  botDescription:
    "Asisten Digital Pengelolaan Keuangan Jemaat GMIM Bukit Hermon Kinaleosan.",
  currency: "IDR",
  timezone: "Asia/Makassar",
  timezoneLabel: "WITA",
  locale: "id-ID",
  logos: {
    /** Official GMIM logo — used on left side of official financial reports */
    gmim: "/images/logo-gmim.jpg",
    /** Official Pemuda GMIM logo — used for website branding & right side of official reports */
    pemudaGmim: "/images/logo-pemuda-gmim.png",
  },
  palette: {
    primaryPurple: "#43236B",
    secondaryPurple: "#68449A",
    deepPurple: "#302047",
    lavender: "#D8C8EC",
    softLavender: "#F0EBF6",
    background: "#F7F5FA",
    surface: "#FFFFFF",
    textPrimary: "#241B2D",
    textSecondary: "#746B7D",
    border: "#E9E3EF",
    success: "#16845B",
    warning: "#D99A28",
    danger: "#C74747",
    info: "#4F6FAE",
  },
} as const;
