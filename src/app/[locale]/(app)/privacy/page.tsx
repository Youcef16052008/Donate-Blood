import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";

const copy = {
  ar: {
    title: "الخصوصية وحقوقك",
    lead: "زمرة الدم معلومة صحية حساسة. هذا ما نحفظه، ومن يراه، وكيف تستعيد التحكم فيه.",
    parts: [
      ["ما نحفظه", ["رقم هاتفك، للدخول فقط", "اسمك وزمرة دمك وجنسك وبلديتك وتاريخ آخر تبرّع", "طلباتك ورسائلك وصور وصفات الدم التي ترفقها"]],
      [
        "من يراه",
        [
          "لا يظهر رقمك في أي قائمة، ولا لأي متبرّع أو عائلة",
          "المستشفى والعائلة يريان اسمك الأول وزمرتك بعد أن تؤكد أنك في الطريق",
          "رقم العائلة يُعطى فقط لمتبرّع أكّد قدومه وللفريق الذي يوثّق الحالة، ويُسجّل كل اطلاع عليه",
          "صور الوصفات تُفتح برابط يعمل خمس دقائق، لفريق موثوق في ولايتك فقط",
        ],
      ],
      [
        "ما لا نفعله",
        ["لا نبيع البيانات ولا نعرض إعلانات", "لا نتتبع موقعك، ونكتفي بالبلدية التي تختارها", "إجاباتك في اختبار الأهلية لا تغادر هاتفك"],
      ],
      [
        "حقوقك",
        [
          "نزّل كل بياناتك في ملف واحد من صفحة حسابك",
          "صحّح معلوماتك أو أوقف التنبيهات متى شئت",
          "احذف حسابك نهائيًا بلمسة، فتُحذف معه طلباتك ورسائلك",
        ],
      ],
    ],
    law: "تستند هذه القواعد إلى القانون 18-07 المتعلق بحماية الأشخاص الطبيعيين في مجال معالجة المعطيات ذات الطابع الشخصي، وتعديله 25-11. معالجة المعطيات الصحية على نطاق وطني تتطلب ترخيصًا مسبقًا من السلطة الوطنية ANPDP، ويجب الحصول عليه قبل الإطلاق الفعلي.",
  },
  fr: {
    title: "Vie privée et droits",
    lead: "Un groupe sanguin est une donnée de santé sensible. Voici ce que nous gardons, qui le voit, et comment garder la main.",
    parts: [
      [
        "Ce que nous gardons",
        [
          "Votre numéro, uniquement pour vous connecter",
          "Votre nom, groupe, sexe, commune et date du dernier don",
          "Vos demandes, vos messages et les bons de sang que vous joignez",
        ],
      ],
      [
        "Qui le voit",
        [
          "Votre numéro n'apparaît dans aucune liste, ni aux donneurs ni aux familles",
          "L'hôpital et la famille voient votre prénom et votre groupe une fois que vous êtes en route",
          "Le numéro de la famille n'est donné qu'à un donneur engagé et à l'équipe qui vérifie le cas, et chaque accès est journalisé",
          "Les bons s'ouvrent par un lien de cinq minutes, réservé à une équipe vérifiée de votre wilaya",
        ],
      ],
      [
        "Ce que nous ne faisons pas",
        [
          "Aucune vente de données, aucune publicité",
          "Aucun suivi de position : la commune choisie nous suffit",
          "Vos réponses au test d'aptitude ne quittent pas votre téléphone",
        ],
      ],
      [
        "Vos droits",
        [
          "Téléchargez toutes vos données en un fichier depuis votre compte",
          "Corrigez vos informations ou coupez les alertes quand vous voulez",
          "Supprimez votre compte d'un geste : demandes et messages disparaissent avec lui",
        ],
      ],
    ],
    law: "Ces règles suivent la loi 18-07 relative à la protection des personnes physiques dans le traitement des données à caractère personnel, modifiée par la loi 25-11. Le traitement de données de santé à l'échelle nationale exige une autorisation préalable de l'ANPDP, à obtenir avant tout lancement réel.",
  },
  en: {
    title: "Vie privée et droits",
    lead: "Un groupe sanguin est une donnée de santé sensible. Voici ce que nous gardons, qui le voit, et comment garder la main.",
    parts: [
      [
        "Ce que nous gardons",
        [
          "Votre numéro, uniquement pour vous connecter",
          "Votre nom, groupe, sexe, commune et date du dernier don",
          "Vos demandes, vos messages et les bons de sang que vous joignez",
        ],
      ],
      [
        "Qui le voit",
        [
          "Votre numéro n'apparaît dans aucune liste, ni aux donneurs ni aux familles",
          "L'hôpital et la famille voient votre prénom et votre groupe une fois que vous êtes en route",
          "Le numéro de la famille n'est donné qu'à un donneur engagé et à l'équipe qui vérifie le cas, et chaque accès est journalisé",
          "Les bons s'ouvrent par un lien de cinq minutes, réservé à une équipe vérifiée de votre wilaya",
        ],
      ],
      [
        "Ce que nous ne faisons pas",
        [
          "Aucune vente de données, aucune publicité",
          "Aucun suivi de position : la commune choisie nous suffit",
          "Vos réponses au test d'aptitude ne quittent pas votre téléphone",
        ],
      ],
      [
        "Vos droits",
        [
          "Téléchargez toutes vos données en un fichier depuis votre compte",
          "Corrigez vos informations ou coupez les alertes quand vous voulez",
          "Supprimez votre compte d'un geste : demandes et messages disparaissent avec lui",
        ],
      ],
    ],
    law: "Ces règles suivent la loi 18-07 relative à la protection des personnes physiques dans le traitement des données à caractère personnel, modifiée par la loi 25-11. Le traitement de données de santé à l'échelle nationale exige une autorisation préalable de l'ANPDP, à obtenir avant tout lancement réel.",
  }
};
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{t.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-2">{t.lead}</p>
      <div className="mt-10 grid max-w-5xl gap-x-16 gap-y-10 md:grid-cols-2">
        {(t.parts as [string, string[]][]).map(([title, items]) => (
          <section key={title}>
            <h2 className="border-b-2 border-ink pb-2 text-xl">{title}</h2>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i} className="py-3">
                  {i}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-12 max-w-3xl rounded-3xl bg-mint p-6 text-ink-2">{t.law}</p>
    </div>
  );
}
