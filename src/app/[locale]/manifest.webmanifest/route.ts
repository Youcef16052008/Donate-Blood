import { dirOf, isLocale } from "@/lib/locale";

const copy = {
  ar: {
    name: "حياة DZ",
    description: "من يحتاج زمرة دمك الآن في ولايتك",
    urgent: "الحالات العاجلة",
    post: "أطلب دمًا",
    centres: "مراكز الدم",
  },
  fr: {
    name: "HayatDZ",
    description: "Qui a besoin de votre groupe sanguin dans votre wilaya",
    urgent: "Cas urgents",
    post: "Demander du sang",
    centres: "Centres de sang",
  },
  en: {
    name: "HayatDZ",
    description: "Qui a besoin de votre groupe sanguin dans votre wilaya",
    urgent: "Cas urgents",
    post: "Demander du sang",
    centres: "Centres de sang",
  }
};

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const l = isLocale(raw) ? raw : "ar";
  const t = copy[l];
  return Response.json(
    {
      id: "/",
      name: t.name,
      short_name: t.name,
      description: t.description,
      lang: l,
      dir: dirOf(l),
      start_url: `/${l}`,
      scope: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#C93756",
      categories: ["health", "medical"],
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
      shortcuts: [
        { name: t.urgent, url: `/${l}/urgent` },
        { name: t.post, url: `/${l}/urgent/new` },
        { name: t.centres, url: `/${l}/centres` },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } },
  );
}
