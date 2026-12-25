"use client";

import { Info, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog } from "./ui";
import { useApp } from "./providers";

const copy = {
  ar: {
    open: "ما هي الصفائح؟",
    title: "صفائح دموية بالفصل الآلي · 30 ثانية",
    lead: "الصفائح ليست دمًا كاملًا، بل جزيئات صغيرة تُساعد الدم على التخثّر.",
    points: [
      "يُسحب الدم عبر آلة لفصل الصفائح وإرجاع باقي المكوّنات إلى جسمك، وتستغرق الجلسة نحو ساعة ونصف.",
      "مرضى السرطان وأمراض الدم والأطفال يحتاجونها عاجلًا لأن علاجهم يخفض صفائحهم ويمنع تخثّر الدم.",
      "بما أن باقي الدم يعود إليك، يستعيد جسمك طاقته أسرع من التبرّع بالدم الكامل.",
    ],
    ok: "فهمت، شكرًا",
  },
  fr: {
    open: "C'est quoi les plaquettes ?",
    title: "Plaquettes par aphérèse · 30 secondes",
    lead: "Les plaquettes ne sont pas du sang total : ce sont de petites cellules qui aident le sang à coaguler.",
    points: [
      "Une machine sépare vos plaquettes et vous rend les autres composants. La séance dure environ une heure et demie.",
      "Les patients en oncologie, en hématologie et les enfants en ont urgemment besoin : les traitements font baisser leurs plaquettes.",
      "Comme le reste de votre sang vous est rendu, vous récupérez plus vite qu'après un don de sang total.",
    ],
    ok: "Compris, merci",
  },
  en: {
    open: "C'est quoi les plaquettes ?",
    title: "Plaquettes par aphérèse · 30 secondes",
    lead: "Les plaquettes ne sont pas du sang total : ce sont de petites cellules qui aident le sang à coaguler.",
    points: [
      "Une machine sépare vos plaquettes et vous rend les autres composants. La séance dure environ une heure et demie.",
      "Les patients en oncologie, en hématologie et les enfants en ont urgemment besoin : les traitements font baisser leurs plaquettes.",
      "Comme le reste de votre sang vous est rendu, vous récupérez plus vite qu'après un don de sang total.",
    ],
    ok: "Compris, merci",
  }
};

/** Dismissible 30-second bilingual apheresis explainer on platelet urgent cases. */
export function PlateletsInfo() {
  const { locale } = useApp();
  const t = copy[locale];
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem("hz_platelets_seen")) {
        localStorage.setItem("hz_platelets_seen", "1");
        const id = window.setTimeout(() => setOpen(true), 0);
        return () => window.clearTimeout(id);
      }
    } catch {
      // Private browsing: the button still opens the explainer.
    }
  }, []);

  return (
    <>
      <button
        type="button"
        className="chip mt-4 min-h-11 bg-mint text-teal-deep"
        onClick={() => setOpen(true)}
      >
        <Info className="size-4" aria-hidden="true" />
        {t.open}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.title}>
        <p className="font-medium text-ink-2">{t.lead}</p>
        <ul className="mt-4 grid gap-3">
          {t.points.map((p) => (
            <li key={p} className="flex gap-3 text-[15px]">
              <Sparkles className="mt-1 size-4 shrink-0 text-teal" aria-hidden="true" />
              <span>{p}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-teal mt-6 w-full" onClick={() => setOpen(false)}>
          {t.ok}
        </button>
      </Dialog>
    </>
  );
}
