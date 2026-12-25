"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/offline";
import { useApp } from "./providers";
import { Dialog, Spinner } from "./ui";

const note = {
  ar: "رابط يعمل خمس دقائق، لك وحدك. سُجّل اطلاعك في سجل التدقيق.",
  fr: "Lien valable cinq minutes, pour vous seul. Cette ouverture est notée au journal d'audit.",
  en: "A five-minute link, for you only. This access is recorded in the audit log.",
};

/** Opens a private document through a short-lived signed link. */
export function SecureDoc({ fileId, label, className = "btn btn-soft" }: { fileId: string; label: string; className?: string }) {
  const { locale, fail } = useApp();
  const [doc, setDoc] = useState<{ url: string; image: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      setDoc(await api<{ url: string; image: boolean }>(`/api/files/${fileId}/link`, { method: "POST", body: {} }));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={() => void open()} disabled={busy}>
        {busy ? <Spinner /> : <FileText className="size-5" aria-hidden="true" />}
        {label}
      </button>
      <Dialog open={doc !== null} onClose={() => setDoc(null)} title={label} wide>
        <p className="mb-4 text-ink-2">{note[locale]}</p>
        {doc?.image && (
          // eslint-disable-next-line @next/next/no-img-element -- private and never cached, so it must skip the image optimizer
          <img src={doc.url} alt={label} className="w-full rounded-xl border border-line" />
        )}
        {doc && !doc.image && <iframe src={doc.url} title={label} className="h-[65dvh] w-full rounded-xl border border-line" />}
      </Dialog>
    </>
  );
}
