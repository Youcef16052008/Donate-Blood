"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bag } from "@/components/bag";

export default function NotFound() {
  const ar = !usePathname().startsWith("/fr");
  return (
    <div className="wrap max-w-2xl pt-16">
      <Bag fill={0} width={64} />
      <h1 className="mt-6 text-4xl">{ar ? "هذه الصفحة غير موجودة" : "Cette page n'existe pas"}</h1>
      <p className="mt-3 text-lg text-ink-2">
        {ar
          ? "ربما أُغلقت الحالة أو تغيّر الرابط. ما زال هناك من يحتاجك."
          : "Le cas a peut-être été clôturé, ou le lien a changé. D'autres ont encore besoin de vous."}
      </p>
      <Link href={ar ? "/ar/urgent" : "/fr/urgent"} className="btn btn-primary btn-lg mt-7">
        {ar ? "الحالات المفتوحة" : "Voir les cas ouverts"}
      </Link>
    </div>
  );
}
