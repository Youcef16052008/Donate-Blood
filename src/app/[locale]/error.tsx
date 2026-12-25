"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Bag } from "@/components/bag";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const ar = !usePathname().startsWith("/fr");
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap max-w-2xl pt-16">
      <Bag fill={0} width={64} />
      <h1 className="mt-6 text-4xl">{ar ? "تعذّر تحميل هذه الصفحة" : "Cette page n'a pas pu se charger"}</h1>
      <p className="mt-3 text-lg text-ink-2">
        {ar
          ? "الخلل من عندنا. أعد المحاولة، وإن كانت الحالة خطيرة فاتصل بالحماية المدنية على 14."
          : "Le problème vient de chez nous. Réessayez. En cas de danger, appelez la Protection civile au 14."}
      </p>
      <button type="button" className="btn btn-primary btn-lg mt-7" onClick={reset}>
        {ar ? "أعد المحاولة" : "Réessayer"}
      </button>
    </div>
  );
}
