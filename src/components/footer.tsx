import Link from "next/link";
import type { Locale } from "@/lib/locale";

const copy = {
  ar: {
    line: "كن الأمل الذي ينتظره أحدهم.",
    danger: "خطر فوري على الحياة؟ اتصل بالحماية المدنية",
    or: "أو",
    give: "للمتبرّعين",
    help: "للعائلات والفرق",
    about: "المنصة",
    links: {
      urgent: "الحالات العاجلة",
      eligibility: "هل يمكنني التبرّع؟",
      centres: "مراكز الدم",
      drives: "حملات التبرّع",
      post: "أطلب دمًا لمريض",
      join: "انضم كفريق موثوق",
      clubs: "ترتيب النوادي",
      privacy: "الخصوصية وحقوقك",
    },
    sources:
      "بيانات المستشفيات من مساهمي OpenStreetMap (رخصة ODbL). ترقيم الولايات وفق المرسوم الرئاسي 26-206. مواعيد التبرّع وفق الوكالة الوطنية للدم. الطبيب في المركز هو من يقرّر أهلية كل متبرّع.",
  },
  fr: {
    line: "Soyez l'espoir que quelqu'un attend.",
    danger: "Danger de mort immédiat ? Appelez la Protection civile",
    or: "ou",
    give: "Pour les donneurs",
    help: "Familles et équipes",
    about: "La plateforme",
    links: {
      urgent: "Cas urgents",
      eligibility: "Puis-je donner ?",
      centres: "Centres de sang",
      drives: "Collectes",
      post: "Demander du sang",
      join: "Rejoindre comme équipe vérifiée",
      clubs: "Classement des clubs",
      privacy: "Vie privée et droits",
    },
    sources:
      "Données hospitalières : contributeurs OpenStreetMap (licence ODbL). Numérotation des wilayas : décret présidentiel 26-206. Intervalles de don : Agence nationale du sang. Le médecin du centre décide de l'aptitude de chaque donneur.",
  },
  en: {
    line: "Soyez l'espoir que quelqu'un attend.",
    danger: "Danger de mort immédiat ? Appelez la Protection civile",
    or: "ou",
    give: "Pour les donneurs",
    help: "Familles et équipes",
    about: "La plateforme",
    links: {
      urgent: "Cas urgents",
      eligibility: "Puis-je donner ?",
      centres: "Centres de sang",
      drives: "Collectes",
      post: "Demander du sang",
      join: "Rejoindre comme équipe vérifiée",
      clubs: "Classement des clubs",
      privacy: "Vie privée et droits",
    },
    sources:
      "Données hospitalières : contributeurs OpenStreetMap (licence ODbL). Numérotation des wilayas : décret présidentiel 26-206. Intervalles de don : Agence nationale du sang. Le médecin du centre décide de l'aptitude de chaque donneur.",
  }
};

export function Footer({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const columns: [string, [string, string][]][] = [
    [
      t.give,
      [
        ["/urgent", t.links.urgent],
        ["/eligibility", t.links.eligibility],
        ["/centres", t.links.centres],
        ["/drives", t.links.drives],
      ],
    ],
    [
      t.help,
      [
        ["/urgent/new", t.links.post],
        ["/join", t.links.join],
        ["/clubs", t.links.clubs],
      ],
    ],
    [t.about, [["/privacy", t.links.privacy]]],
  ];
  return (
    <footer className="mt-20 bg-ink text-white lg:mt-28">
      <div className="wrap grid gap-10 py-12 lg:grid-cols-[1.5fr_2fr] lg:py-16">
        <div>
          <p className="font-display text-2xl font-bold sm:text-3xl">{t.line}</p>
          <p className="mt-5 max-w-sm text-rose-2">
            {t.danger}{" "}
            <a href="tel:14" className="num font-bold text-white underline underline-offset-4">
              14
            </a>{" "}
            {t.or}{" "}
            <a href="tel:1021" className="num font-bold text-white underline underline-offset-4">
              1021
            </a>
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {columns.map(([title, links]) => (
            <div key={title}>
              <h2 className="font-sans text-sm font-semibold text-crimson-soft">{title}</h2>
              <ul className="mt-2">
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link
                      href={`/${locale}${href}`}
                      className="inline-block py-1.5 text-rose-2 hover:text-white hover:underline hover:underline-offset-4"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="text-sm text-rose-2/80 lg:col-span-2">{t.sources}</p>
      </div>
    </footer>
  );
}
