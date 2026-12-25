"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BLOOD_TYPES, showType } from "@/lib/blood";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";
import { WilayaSelect } from "./ui";

const copy = {
  ar: { type: "زمرة دمي", unknown: "لا أعرفها", wilaya: "ولايتي", all: "كل الولايات", go: "أرني من يحتاجني" },
  fr: { type: "Mon groupe", unknown: "Je ne sais pas", wilaya: "Ma wilaya", all: "Toutes les wilayas", go: "Voir qui a besoin de moi" },
  en: { type: "Mon groupe", unknown: "Je ne sais pas", wilaya: "Ma wilaya", all: "Toutes les wilayas", go: "Voir qui a besoin de moi" }
};

export function Finder({ wilayas }: { wilayas: WilayaView[] }) {
  const { locale, viewer } = useApp();
  const t = copy[locale];
  const router = useRouter();
  const [type, setType] = useState<string>(viewer?.bloodType ?? "");
  const [wilaya, setWilaya] = useState(viewer?.wilayaId ? String(viewer.wilayaId) : "");

  return (
    <form
      className="grid grid-cols-2 gap-3 sm:max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new URLSearchParams();
        if (type) q.set("for", type);
        if (wilaya) q.set("wilaya", wilaya);
        router.push(`/${locale}/urgent${q.size ? `?${q}` : ""}`);
      }}
    >
      <label>
        <span className="mb-1.5 block font-semibold">{t.type}</span>
        <select className="control" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">{t.unknown}</option>
          {BLOOD_TYPES.map((b) => (
            <option key={b} value={b}>
              {`\u2066${showType(b)}\u2069`}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="mb-1.5 block font-semibold">{t.wilaya}</span>
        <WilayaSelect wilayas={wilayas} all={t.all} value={wilaya} onChange={(e) => setWilaya(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary btn-lg col-span-2">
        {t.go}
      </button>
    </form>
  );
}
