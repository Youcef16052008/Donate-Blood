"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Bag } from "./bag";
import { useApp } from "./providers";

const copy = {
  ar: {
    yes: "نعم",
    no: "لا",
    back: "السؤال السابق",
    step: (n: number) => `السؤال ${n} من 5`,
    again: "أعد الأسئلة",
    questions: [
      {
        q: "هل عمرك بين 18 و65 سنة؟",
        hint: "",
        ok: true,
        stop: "التبرّع بالدم في الجزائر متاح من 18 إلى 65 سنة. يمكنك مع ذلك مشاركة حالة عاجلة أو مرافقة متبرّع.",
      },
      {
        q: "هل وزنك 50 كيلوغرامًا أو أكثر؟",
        hint: "",
        ok: true,
        stop: "تحت 50 كغ يكون التبرّع متعبًا لجسمك. شارك الحالات مع من حولك، فهذا ينقذ أيضًا.",
      },
      {
        q: "هل تبرّعت خلال آخر 3 أشهر؟",
        hint: "للنساء: خلال آخر 4 أشهر.",
        ok: false,
        stop: "جسمك لا يزال يعوّض ما قدّمته. ننتظر 3 أشهر للرجال و4 أشهر للنساء بين تبرّعين.",
      },
      {
        q: "هل كنت مريضًا خلال آخر 14 يومًا؟",
        hint: "حمّى أو عدوى أو علاج بالمضادات الحيوية.",
        ok: false,
        stop: "انتظر أسبوعين بعد الشفاء ثم عد. سلامتك وسلامة المريض أولًا.",
      },
      {
        q: "هل مررت بأحد هذه الأمور مؤخرًا؟",
        hint: "وشم أو ثقب أو عملية جراحية خلال 4 أشهر، أو حمل أو ولادة خلال 6 أشهر.",
        ok: false,
        stop: "هذا يؤجّل التبرّع ولا يلغيه. اسأل طبيب المركز عن الموعد المناسب لك.",
      },
    ],
    passTitle: "يمكنك التبرّع مبدئيًا",
    passBody: "الطبيب في المركز يؤكد ذلك بفحص قصير قبل التبرّع.",
    bring: ["أحضر بطاقة هويتك", "كُل وجبة خفيفة واشرب ماءً، ولا تأتِ صائمًا", "خصّص نحو 45 دقيقة، والتبرّع نفسه 8 إلى 10 دقائق"],
    cta: "أرني من يحتاجني",
    centres: "أقرب مركز",
    waitTitle: "ليس اليوم",
    waitCta: "شارك حالة عاجلة",
    alt: "متبرّعة تبتسم بعد التبرّع وهي تشرب عصيرًا",
  },
  fr: {
    yes: "Oui",
    no: "Non",
    back: "Question précédente",
    step: (n: number) => `Question ${n} sur 5`,
    again: "Recommencer",
    questions: [
      {
        q: "Avez-vous entre 18 et 65 ans ?",
        hint: "",
        ok: true,
        stop: "En Algérie, on donne son sang de 18 à 65 ans. Vous pouvez quand même partager un cas urgent ou accompagner un donneur.",
      },
      {
        q: "Pesez-vous 50 kg ou plus ?",
        hint: "",
        ok: true,
        stop: "Sous 50 kg, un don fatiguerait trop votre corps. Partagez les cas autour de vous, cela sauve aussi.",
      },
      {
        q: "Avez-vous donné au cours des 3 derniers mois ?",
        hint: "Pour les femmes : au cours des 4 derniers mois.",
        ok: false,
        stop: "Votre corps reconstitue encore ce que vous avez donné. On attend 3 mois (hommes) ou 4 mois (femmes) entre deux dons.",
      },
      {
        q: "Avez-vous été malade ces 14 derniers jours ?",
        hint: "Fièvre, infection ou antibiotiques.",
        ok: false,
        stop: "Attendez deux semaines après la guérison, puis revenez. Votre sécurité et celle du patient d'abord.",
      },
      {
        q: "L'une de ces situations vous concerne-t-elle ?",
        hint: "Tatouage, piercing ou opération depuis moins de 4 mois, grossesse ou accouchement depuis moins de 6 mois.",
        ok: false,
        stop: "Le don est reporté, pas annulé. Demandez au médecin du centre à partir de quand vous pourrez donner.",
      },
    ],
    passTitle: "Vous pouvez donner, en principe",
    passBody: "Le médecin du centre le confirme par un court examen avant le don.",
    bring: [
      "Prenez votre pièce d'identité",
      "Mangez léger, buvez de l'eau, ne venez pas à jeun",
      "Prévoyez environ 45 minutes, dont 8 à 10 pour le don",
    ],
    cta: "Voir qui a besoin de moi",
    centres: "Centre le plus proche",
    waitTitle: "Pas aujourd'hui",
    waitCta: "Partager un cas urgent",
    alt: "Une donneuse souriante boit un jus après son don",
  },
  en: {
    yes: "Oui",
    no: "Non",
    back: "Question précédente",
    step: (n: number) => `Question ${n} sur 5`,
    again: "Recommencer",
    questions: [
      {
        q: "Avez-vous entre 18 et 65 ans ?",
        hint: "",
        ok: true,
        stop: "En Algérie, on donne son sang de 18 à 65 ans. Vous pouvez quand même partager un cas urgent ou accompagner un donneur.",
      },
      {
        q: "Pesez-vous 50 kg ou plus ?",
        hint: "",
        ok: true,
        stop: "Sous 50 kg, un don fatiguerait trop votre corps. Partagez les cas autour de vous, cela sauve aussi.",
      },
      {
        q: "Avez-vous donné au cours des 3 derniers mois ?",
        hint: "Pour les femmes : au cours des 4 derniers mois.",
        ok: false,
        stop: "Votre corps reconstitue encore ce que vous avez donné. On attend 3 mois (hommes) ou 4 mois (femmes) entre deux dons.",
      },
      {
        q: "Avez-vous été malade ces 14 derniers jours ?",
        hint: "Fièvre, infection ou antibiotiques.",
        ok: false,
        stop: "Attendez deux semaines après la guérison, puis revenez. Votre sécurité et celle du patient d'abord.",
      },
      {
        q: "L'une de ces situations vous concerne-t-elle ?",
        hint: "Tatouage, piercing ou opération depuis moins de 4 mois, grossesse ou accouchement depuis moins de 6 mois.",
        ok: false,
        stop: "Le don est reporté, pas annulé. Demandez au médecin du centre à partir de quand vous pourrez donner.",
      },
    ],
    passTitle: "Vous pouvez donner, en principe",
    passBody: "Le médecin du centre le confirme par un court examen avant le don.",
    bring: [
      "Prenez votre pièce d'identité",
      "Mangez léger, buvez de l'eau, ne venez pas à jeun",
      "Prévoyez environ 45 minutes, dont 8 à 10 pour le don",
    ],
    cta: "Voir qui a besoin de moi",
    centres: "Centre le plus proche",
    waitTitle: "Pas aujourd'hui",
    waitCta: "Partager un cas urgent",
    alt: "Une donneuse souriante boit un jus après son don",
  }
};

/** Runs entirely on the phone: works offline, and no answer is ever sent anywhere. */
export function Quiz() {
  const { locale } = useApp();
  const t = copy[locale];
  const [step, setStep] = useState(0);
  const [stopped, setStopped] = useState<number | null>(null);
  const passed = step === t.questions.length;
  const restart = () => {
    setStep(0);
    setStopped(null);
  };

  if (stopped !== null || passed) {
    return (
      <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1fr_20rem]" aria-live="polite">
        <div className="animate-rise">
          <Bag fill={passed ? 1 : stopped! / 5} width={72} />
          <h2 className={`mt-6 text-4xl ${passed ? "text-teal" : ""}`}>{passed ? t.passTitle : t.waitTitle}</h2>
          <p className="mt-3 max-w-xl text-lg text-ink-2">{passed ? t.passBody : t.questions[stopped!].stop}</p>
          {passed && (
            <ul className="mt-6 max-w-xl divide-y divide-line border-y border-line text-lg">
              {t.bring.map((b) => (
                <li key={b} className="py-3">
                  {b}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/urgent`} className="btn btn-primary btn-lg">
              {passed ? t.cta : t.waitCta}
            </Link>
            {passed && (
              <Link href={`/${locale}/centres`} className="btn btn-soft btn-lg">
                {t.centres}
              </Link>
            )}
            <button type="button" className="btn btn-lg text-ink-2 hover:text-ink" onClick={restart}>
              {t.again}
            </button>
          </div>
        </div>
        {passed && <Image src="/art/ready.webp" alt={t.alt} width={786} height={924} className="mx-auto w-full max-w-56 lg:max-w-none" />}
      </div>
    );
  }

  const q = t.questions[step];
  const answer = (yes: boolean) => (yes === q.ok ? setStep(step + 1) : setStopped(step));
  return (
    <div className="grid items-center gap-x-16 gap-y-8 sm:grid-cols-[8.5rem_1fr]">
      <div className="max-sm:hidden">
        <Bag fill={step / 5} width={136} />
      </div>
      <div key={step} className="animate-rise">
        <p className="font-semibold text-ink-3">{t.step(step + 1)}</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">{q.q}</h2>
        <p className="mt-2 min-h-8 max-w-xl text-lg text-ink-2">{q.hint}</p>
        <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
          <button type="button" className="btn btn-lg !min-h-20 bg-mint !text-2xl text-teal hover:bg-mint-2" onClick={() => answer(true)}>
            {t.yes}
          </button>
          <button
            type="button"
            className="btn btn-lg !min-h-20 bg-rose !text-2xl text-crimson hover:bg-rose-2"
            onClick={() => answer(false)}
          >
            {t.no}
          </button>
        </div>
        <button
          type="button"
          className={`mt-6 py-2 font-medium text-ink-2 underline underline-offset-4 ${step ? "" : "invisible"}`}
          onClick={() => setStep(step - 1)}
        >
          {t.back}
        </button>
      </div>
    </div>
  );
}
