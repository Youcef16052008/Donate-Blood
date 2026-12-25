import { Droplets, ShieldCheck, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bag } from "@/components/bag";
import { HeroMedia } from "@/components/hero-media";
import { WilayaBoard, type Tile } from "@/components/board";
import { CaseRow } from "@/components/case-row";
import { DriveCard } from "@/components/drive-card";
import { Finder } from "@/components/finder";
import { Empty } from "@/components/ui";
import { common } from "@/i18n/common";
import { distanceKm } from "@/lib/geo";
import { arPlural, frPlural, isLocale, pick } from "@/lib/locale";
import { getViewer } from "@/server/auth";
import { listCases } from "@/server/cases";
import { upcomingDrives } from "@/server/drives";
import { currentSeason } from "@/server/settings";
import { casesByWilaya, leaderboard, listWilayas } from "@/server/stats";

const copy = {
  ar: {
    h1: "كن الأمل لي راه يستنى فيه غيرك",
    lead: "أول منصة جزائرية تربط المتبرعين، النوادي الموثقة ومراكز حقن الدم (CTS) عبر 69 ولاية. إشعارات سريعة، خصوصية تامة، وتخدم حتى بلا أنترنت.",
    seeUrgent: "شوف الحالات المستعجلة قريب منك",
    register: "سجّل كمتبرّع",
    need: "+ نشر حالة مستعجلة",
    live: (cases: number, wilayas: number, missing: number) =>
      `الآن: ${common.ar.cases(cases)} في ${arPlural(wilayas, "ولاية واحدة", "ولايتين", "ولايات", "ولاية")}، ${missing ? `ينقصها ${common.ar.bags(missing)}` : "وكل أكياسها مغطّاة"}.`,
    heroAlt: "متبرّع مرتاح على كرسي التبرّع يبتسم، وبجانبه ممرضة مبتسمة تدوّن ملاحظاتها",
    urgent: "ينتظرون الآن",
    mine: "يناسبهم دمك، الأقرب أولًا",
    all: "كل الحالات المفتوحة",
    calm: "لا أحد ينتظر الآن",
    calmBody: "هذا خبر مليح. سجّل زمرتك وننبّهوك كي تكون أول حاجة قريبة منك.",
    calmCta: "سجّل زمرتي",
    board: "69 ولاية، لحظة بلحظة",
    boardBody: "كل مربّع ولاية برقمها. الأحمر يعني أن أحدًا هناك ينتظر.",
    legend: { on: "أكياس ناقصة", covered: "حالات مغطّاة", off: "لا حالات مفتوحة" },
    tile: (c: string, b: string | null) => (b ? `${c}، ينقصها ${b}` : `${c}، كلها مغطّاة`),
    quiet: "لا حالات مفتوحة",
    how: "كيف يصل الكيس إلى المريض",
    steps: [
      ["العائلة أو المستشفى ينشر الطلب", "دقيقة واحدة تكفي. صورة وصفة الدم تبقى خاصة ولا تظهر في المنشور."],
      ["فريق من الولاية يتحقق", "منسّق المستشفى أو نادٍ معتمد يقرأ الوصفة ويوثّق الحالة."],
      ["الرادار ينبّه الأقرب أولًا", "المتبرّعون المتوافقون ضمن 15 كم، ثم يتّسع النطاق وحده إن بقي نقص."],
      ["المتبرّعون يصلون والعدّاد يمتلئ", "كل من يقول «راني في الطريق» يظهر فورًا، فلا يتنقّل أحد دون حاجة."],
    ],
    trust: "من يقف وراء كل حالة",
    trustVerified: "أكّدها مستشفى أو نادٍ معتمد بعد قراءة وصفة الدم. كيسها ممتلئ اللون.",
    trustCommunity: "نشرها شخص عادي ولم تُؤكَّد بعد. كيسها مفرّغ اللون، ولا يتجاوز تنبيهها 15 كم.",
    phone: "رقم هاتفك لا يظهر لأي عائلة أو متبرّع. أنت من يقرّر أن يتصل أو يراسل.",
    seasonTitle: { ramadan: "الليلة بعد التراويح، المراكز مفتوحة", other: "في رمضان، نتبرّع بعد التراويح" },
    seasonBody: {
      ramadan: "انتقلت مواعيد المراكز إلى توقيت رمضان. تبرّع بعد الإفطار بساعتين، واشرب الكثير من الماء.",
      other:
        "مع أول ليلة من رمضان تنتقل مواعيد المراكز تلقائيًا إلى ما بعد التراويح. وفي الصيف، حين يقلّ المتبرّعون، يتّسع رادار التنبيه بضعف السرعة.",
      summer: "في الصيف يقلّ المتبرّعون وتكثر الحوادث، لذلك يتّسع رادار التنبيه بضعف السرعة. إن كنت بخير اليوم، فهذا أفضل وقت لتتبرّع.",
    },
    seasonCta: "المراكز ومواعيدها",
    seasonAlt: "عائلة تصل ليلًا إلى مركز للتبرّع بالدم في رمضان، والممرضة تستقبلها عند الباب",
    ready: "أول مرة؟ تأكّد في 30 ثانية",
    readyBody: "خمسة أسئلة قبل أن تتنقّل، حتى دون إنترنت.",
    rules: ["عمرك بين 18 و65 سنة", "وزنك 50 كغ أو أكثر", "مرّت 3 أشهر على آخر تبرّع للرجال، و4 للنساء"],
    readyCta: "نقدر نتبرع اليوم؟ (30 ثانية)",
    readyAlt: "متبرّعة تبتسم بعد التبرّع وهي تشرب عصيرًا وأمامها تمر",
    drives: "حملات قريبة",
    drivesAll: "كل الحملات",
    drivesAlt: "متطوعون من نادٍ جامعي يستقبلون المتبرّعين أمام خيمة وشاحنة تبرّع",
    clubs: "النوادي الأكثر أثرًا",
    clubsBody: "آخر 30 يومًا",
    clubsAll: "الترتيب الكامل",
    donated: "تبرّعًا",
    join: "عندكم نادٍ أو جمعية أو تعملون في مستشفى؟",
    joinBody: "انضموا كفريق موثوق: وثّقوا حالات ولايتكم، وانشروا حملاتكم، وحدّثوا المخزون في ثوانٍ.",
    joinCta: "سجّلوا فريقكم",
  },
  fr: {
    h1: "Soyez l'espoir dont quelqu'un a besoin",
    lead: "La plateforme algérienne reliant donneurs, clubs vérifiés et banques CTS sur 69 wilayas. Alertes rapides, vie privée protégée, même hors-ligne.",
    seeUrgent: "Voir les urgences près de moi",
    register: "S'inscrire comme donneur",
    need: "+ Publier une urgence",
    live: (cases: number, wilayas: number, missing: number) =>
      `En ce moment : ${cases} cas ouvert${cases > 1 ? "s" : ""} dans ${frPlural(wilayas, "wilaya", "wilayas")}, ${missing ? `il manque ${common.fr.bags(missing)}` : "toutes les poches sont couvertes"}.`,
    heroAlt: "Un donneur détendu sourit dans son fauteuil, à côté d'une infirmière souriante qui prend des notes",
    urgent: "Ils attendent maintenant",
    mine: "Votre sang leur convient, du plus proche au plus loin",
    all: "Tous les cas ouverts",
    calm: "Personne n'attend en ce moment",
    calmBody: "C'est une bonne nouvelle. Enregistrez votre groupe pour être prévenu au premier besoin près de vous.",
    calmCta: "Enregistrer mon groupe",
    board: "69 wilayas, en direct",
    boardBody: "Chaque case est une wilaya, avec son numéro. En rouge, quelqu'un y attend.",
    legend: { on: "Poches manquantes", covered: "Cas couverts", off: "Aucun cas ouvert" },
    tile: (c: string, b: string | null) => (b ? `${c}, il manque ${b}` : `${c}, tout est couvert`),
    quiet: "aucun cas ouvert",
    how: "Comment la poche arrive jusqu'au patient",
    steps: [
      ["La famille ou l'hôpital publie", "Une minute suffit. La photo du bon de sang reste privée et n'apparaît jamais."],
      ["Une équipe de la wilaya vérifie", "Le coordinateur de l'hôpital ou un club agréé lit le bon et valide le cas."],
      ["Le radar alerte les plus proches", "Les donneurs compatibles à moins de 15 km, puis plus loin s'il manque encore des poches."],
      ["Les donneurs arrivent, le compteur monte", "Chaque « Je suis en route » s'affiche aussitôt. Personne ne se déplace pour rien."],
    ],
    trust: "Qui se porte garant de chaque cas",
    trustVerified: "Confirmé par un hôpital ou un club agréé après lecture du bon de sang. Sa poche est pleine.",
    trustCommunity: "Publié par un particulier, pas encore confirmé. Sa poche est vide et son alerte ne dépasse pas 15 km.",
    phone: "Ni les familles ni les donneurs ne voient votre numéro. C'est vous qui choisissez d'appeler ou d'écrire.",
    seasonTitle: {
      ramadan: "Ce soir après les Tarawih, les centres sont ouverts",
      other: "Pendant le Ramadan, on donne après les Tarawih",
    },
    seasonBody: {
      ramadan: "Les centres sont passés aux horaires du Ramadan. Donnez deux heures après la rupture du jeûne et buvez beaucoup d'eau.",
      other:
        "Dès la première nuit du Ramadan, les horaires passent automatiquement à l'après-Tarawih. L'été, quand les donneurs se font rares, le radar s'élargit deux fois plus vite.",
      summer:
        "L'été, les donneurs partent et les accidents augmentent : le radar s'élargit deux fois plus vite. Si vous êtes en forme aujourd'hui, c'est le meilleur moment pour donner.",
    },
    seasonCta: "Centres et horaires",
    seasonAlt: "Une famille arrive de nuit dans un centre de don pendant le Ramadan, accueillie par l'infirmière",
    ready: "Première fois ? Vérifiez en 30 secondes",
    readyBody: "Cinq questions avant de vous déplacer, même sans internet.",
    rules: ["Vous avez entre 18 et 65 ans", "Vous pesez 50 kg ou plus", "Votre dernier don date de 3 mois (hommes) ou 4 mois (femmes)"],
    readyCta: "Puis-je donner ? (30s)",
    readyAlt: "Une donneuse souriante boit un jus après son don, des dattes posées devant elle",
    drives: "Prochaines collectes",
    drivesAll: "Toutes les collectes",
    drivesAlt: "Des bénévoles d'un club universitaire accueillent les donneurs devant une tente et un camion de collecte",
    clubs: "Les clubs qui comptent",
    clubsBody: "30 derniers jours",
    clubsAll: "Classement complet",
    donated: "dons",
    join: "Vous animez un club, une association ou un service hospitalier ?",
    joinBody:
      "Devenez équipe vérifiée : validez les cas de votre wilaya, publiez vos collectes, mettez à jour le stock en quelques secondes.",
    joinCta: "Inscrire notre équipe",
  },
  en: {
    h1: "Be the hope someone needs today",
    lead: "Algeria's trusted network connecting donors, verified clubs, and CTS blood banks across 69 wilayas. Fast alerts, full privacy, works offline.",
    seeUrgent: "See urgent cases nearby",
    register: "Register as a donor",
    need: "+ Post urgent need",
    live: (cases: number, wilayas: number, missing: number) =>
      `Right now: ${cases} open case${cases === 1 ? "" : "s"} across ${wilayas} wilaya${wilayas === 1 ? "" : "s"}, ${missing ? `${common.en.bags(missing)} still needed` : "every bag is covered"}.`,
    heroAlt: "A relaxed donor smiling in a donation chair beside a smiling nurse taking notes",
    urgent: "Waiting right now",
    mine: "Your blood type can help, closest first",
    all: "All open cases",
    calm: "No one is waiting right now",
    calmBody: "That's good news. Save your blood type and we'll alert you at the first nearby need.",
    calmCta: "Save my blood type",
    board: "69 wilayas, live",
    boardBody: "Each square is a wilaya with its number. Red means someone there is waiting.",
    legend: { on: "Bags needed", covered: "Cases covered", off: "No open cases" },
    tile: (c: string, b: string | null) => (b ? `${c}, ${b} missing` : `${c}, fully covered`),
    quiet: "no open cases",
    how: "How a bag reaches the patient",
    steps: [
      ["Family or hospital posts the need", "One minute is enough. The prescription photo stays private and never appears publicly."],
      ["A local team verifies it", "A hospital coordinator or approved club reads the prescription and verifies the case."],
      ["The radar alerts the closest first", "Compatible donors within 15 km first, then the radius expands automatically if bags are still missing."],
      ["Donors arrive and the counter fills", "Every “I'm on my way” appears instantly, so no one travels for nothing."],
    ],
    trust: "Who stands behind each case",
    trustVerified: "Confirmed by a hospital or approved club after reading the prescription. Its bag is full.",
    trustCommunity: "Posted by a member of the public and not yet confirmed. Its bag is empty and alerts stay within 15 km.",
    phone: "Neither families nor donors see your phone number. You choose whether to call or message.",
    seasonTitle: { ramadan: "Tonight after Tarawih, centres are open", other: "During Ramadan, donate after Tarawih" },
    seasonBody: {
      ramadan: "Centres have switched to Ramadan hours. Donate two hours after iftar and drink plenty of water.",
      other: "From the first night of Ramadan, centre hours automatically move to after Tarawih. In summer, when donors are scarce, the alert radar expands twice as fast.",
      summer: "In summer donors are fewer and accidents rise, so the alert radar expands twice as fast. If you feel well today, it's the best time to give.",
    },
    seasonCta: "Centres and hours",
    seasonAlt: "A family arriving at a blood donation centre at night during Ramadan, welcomed by a nurse",
    ready: "First time? Check in 30 seconds",
    readyBody: "Five questions before you travel, even without internet.",
    rules: ["You are between 18 and 65 years old", "You weigh 50 kg or more", "Your last donation was 3 months ago (men) or 4 months ago (women)"],
    readyCta: "Can I donate today? (30s)",
    readyAlt: "A smiling donor drinking juice after donating, with dates on the table",
    drives: "Upcoming drives",
    drivesAll: "All drives",
    drivesAlt: "University club volunteers welcoming donors in front of a tent and donation truck",
    clubs: "Clubs making an impact",
    clubsBody: "Last 30 days",
    clubsAll: "Full ranking",
    donated: "donations",
    join: "Run a club, association, or hospital service?",
    joinBody: "Join as a verified team: verify cases in your wilaya, publish drives, and update stock in seconds.",
    joinCta: "Register your team",
  },
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const c = common[locale];
  const viewer = await getViewer();
  const [found, wilayas, perWilaya, drives, clubs, { season }] = await Promise.all([
    listCases(viewer?.bloodType ? { compatibleWith: viewer.bloodType } : { limit: 5 }),
    listWilayas(),
    casesByWilaya(),
    upcomingDrives({ limit: 3 }),
    leaderboard(),
    currentSeason(),
  ]);
  // Signed-in donors see the patients their blood suits, nearest first.
  const home = viewer?.bloodType && viewer.lat !== null && viewer.lng !== null ? { lat: viewer.lat, lng: viewer.lng } : null;
  const personal = home !== null && found.length > 0;
  const cases = (personal ? found : found.length ? found : await listCases({ limit: 5 }))
    .map((x) => ({ x, km: personal ? Math.round(distanceKm(home, x)) : undefined, covered: x.bagsPledged >= x.bagsNeeded }))
    .sort((a, b) => (personal ? Number(a.covered) - Number(b.covered) || a.km! - b.km! : 0))
    .slice(0, 5);
  const stats = Object.values(perWilaya);
  const total = stats.reduce((n, s) => n + s.cases, 0);
  const missing = stats.reduce((n, s) => n + s.missing, 0);
  const tiles: Record<number, Tile> = Object.fromEntries(
    wilayas.map((w) => {
      const s = perWilaya[w.id];
      if (!s) return [w.id, { tone: "none", text: t.quiet }];
      return [w.id, { tone: s.missing ? "crimson" : "teal", text: t.tile(c.cases(s.cases), s.missing ? c.bags(s.missing) : null) }];
    }),
  );
  const ramadan = season === "ramadan";

  return (
    <>
      <section className="wrap grid items-center gap-x-10 gap-y-5 pb-10 pt-4 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:pb-14 lg:pt-10">
        <HeroMedia alt={t.heroAlt} />
        <div>
          <h1 className="text-[2.15rem] sm:text-5xl xl:text-[3.9rem]">{t.h1}</h1>
          <p className="mt-3 max-w-xl text-lg text-ink-2 lg:mt-5 lg:text-xl">{t.lead}</p>
          <div className="mt-5 flex flex-wrap gap-3 lg:mt-7">
            <Link href={`/${locale}/urgent`} className="btn btn-primary btn-lg">
              <Droplets className="size-5" aria-hidden="true" />
              {t.seeUrgent}
              {total > 0 && (
                <span className="num grid min-w-6 place-items-center rounded-full bg-white/25 px-1.5 py-0.5 text-sm font-bold">
                  {total}
                </span>
              )}
            </Link>
            <Link href={`/${locale}/${viewer?.consentAcceptedAt ? "me" : "welcome"}`} className="btn btn-teal btn-lg">
              {t.register}
            </Link>
          </div>
          <div className="mt-5 lg:mt-8">
            <Finder wilayas={wilayas} />
          </div>
          <p className="mt-4">
            <Link href={`/${locale}/urgent/new`} className="link">
              {t.need}
            </Link>
          </p>
          {total > 0 && <p className="mt-5 text-ink-2">{t.live(total, stats.length, missing)}</p>}
        </div>
      </section>

      <section className="wrap grid gap-x-16 gap-y-14 pt-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-2 border-ink pb-3">
            <h2 className="text-2xl sm:text-3xl">{personal ? t.mine : t.urgent}</h2>
            <Link href={`/${locale}/urgent`} className="link">
              {t.all}
            </Link>
          </div>
          {cases.length ? (
            <ul className="divide-y divide-line">
              {cases.map(({ x, km }) => (
                <CaseRow key={x.id} c={x} km={km} />
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <Empty title={t.calm} body={t.calmBody}>
                <Link href={`/${locale}/me`} className="btn btn-teal">
                  {t.calmCta}
                </Link>
              </Empty>
            </div>
          )}
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-2xl">{t.board}</h2>
          <p className="mb-5 mt-1 text-ink-2">{t.boardBody}</p>
          <WilayaBoard
            wilayas={wilayas}
            tiles={tiles}
            hrefBase={`/${locale}/urgent?wilaya=`}
            legend={[
              { tone: "crimson", label: t.legend.on },
              { tone: "teal", label: t.legend.covered },
              { tone: "none", label: t.legend.off },
            ]}
          />
        </div>
      </section>

      <section className="mt-20 bg-rose py-16 lg:mt-28 lg:py-20">
        <div className="wrap">
          <h2 className="max-w-2xl text-3xl sm:text-4xl">{t.how}</h2>
          <ol className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {t.steps.map(([title, body], i) => (
              <li key={title} className="flex gap-5 lg:block">
                <Bag fill={[0.08, 0.35, 0.65, 1][i]} width={64} />
                <div className="lg:mt-5">
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-1.5 text-ink-2">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-14 grid gap-x-10 gap-y-6 border-t border-rose-2 pt-9 lg:grid-cols-[1fr_1.25fr_1.25fr]">
            <div>
              <h3 className="text-xl">{t.trust}</h3>
              <p className="mt-2 text-ink-2">{t.phone}</p>
            </div>
            <p>
              <span className="mb-1.5 flex items-center gap-2 font-semibold text-teal">
                <ShieldCheck className="size-5" aria-hidden="true" />
                {c.verified}
              </span>
              {t.trustVerified}
            </p>
            <p>
              <span className="mb-1.5 flex items-center gap-2 font-semibold text-ink-2">
                <Users className="size-5" aria-hidden="true" />
                {c.community}
              </span>
              {t.trustCommunity}
            </p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-[#084953] text-white">
        <div className="mx-auto grid max-w-[100rem] lg:grid-cols-[1fr_1.15fr]">
          <div className="flex flex-col justify-center px-[clamp(1rem,4vw,2.5rem)] py-14 lg:py-20 lg:ps-[max(2.5rem,calc((100vw-75rem)/2+2.5rem))] lg:pe-14">
            <h2 className="text-3xl sm:text-4xl">{ramadan ? t.seasonTitle.ramadan : t.seasonTitle.other}</h2>
            <p className="mt-5 max-w-lg text-lg text-mint">
              {season === "summer" ? t.seasonBody.summer : ramadan ? t.seasonBody.ramadan : t.seasonBody.other}
            </p>
            <div className="mt-8">
              <Link href={`/${locale}/centres`} className="btn btn-lg bg-white text-teal-deep hover:bg-mint">
                {t.seasonCta}
              </Link>
            </div>
          </div>
          <Image
            src="/art/ramadan.webp"
            alt={t.seasonAlt}
            width={1700}
            height={1124}
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="size-full min-h-72 object-cover"
          />
        </div>
      </section>

      <section className="wrap grid items-center gap-x-20 gap-y-8 pt-20 lg:grid-cols-[1.1fr_1fr] lg:pt-28">
        <div>
          <h2 className="text-3xl sm:text-4xl">{t.ready}</h2>
          <p className="mt-3 text-lg text-ink-2">{t.readyBody}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line text-lg font-medium">
            {t.rules.map((r) => (
              <li key={r} className="py-3.5">
                {r}
              </li>
            ))}
          </ul>
          <Link href={`/${locale}/eligibility`} className="btn btn-teal btn-lg mt-7">
            {t.readyCta}
          </Link>
        </div>
        <div className="max-lg:order-first">
          <Image
            src="/images/ready-donor.jpg"
            alt={t.readyAlt}
            width={1200}
            height={1200}
            sizes="(min-width: 1024px) 480px, 92vw"
            className="mx-auto aspect-[4/5] w-full max-w-md rounded-[2rem] object-cover shadow-lift ring-1 ring-black/5"
          />
        </div>
      </section>

      {drives.length > 0 && (
        <section className="wrap grid gap-x-16 gap-y-12 pt-20 lg:grid-cols-[1.25fr_1fr] lg:pt-28">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 border-b-2 border-ink pb-3">
              <h2 className="text-2xl sm:text-3xl">{t.drives}</h2>
              <Link href={`/${locale}/drives`} className="link">
                {t.drivesAll}
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {drives.map((d) => (
                <DriveCard key={d.id} d={d} locale={locale} />
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <Image
              src="/art/drive.webp"
              alt={t.drivesAlt}
              width={1500}
              height={992}
              sizes="(min-width: 1024px) 480px, 92vw"
              className="w-full"
            />
            <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 className="text-xl">
                {t.clubs} <span className="font-sans text-base font-normal text-ink-3">{t.clubsBody}</span>
              </h2>
              <Link href={`/${locale}/clubs`} className="link">
                {t.clubsAll}
              </Link>
            </div>
            <ol className="mt-2 divide-y divide-line">
              {clubs.slice(0, 3).map((club, i) => (
                <li key={club.id} className="flex items-center gap-4 py-3">
                  <span className="num w-6 text-xl font-bold text-crimson">{i + 1}</span>
                  <span className="me-auto min-w-0 truncate font-medium">{pick(locale, club.name_ar, club.name_fr)}</span>
                  <span className="shrink-0 text-ink-2">
                    <bdi className="num font-bold text-ink">{club.donated}</bdi> {t.donated}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="wrap pt-20 lg:pt-28">
        <div className="flex flex-col items-start gap-6 rounded-[2rem] bg-mint p-7 sm:p-12 lg:flex-row lg:items-center lg:justify-between lg:gap-14">
          <div>
            <h2 className="max-w-2xl text-2xl sm:text-3xl">{t.join}</h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-2">{t.joinBody}</p>
          </div>
          <Link href={`/${locale}/join`} className="btn btn-teal btn-lg shrink-0">
            {t.joinCta}
          </Link>
        </div>
      </section>
    </>
  );
}
