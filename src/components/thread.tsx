"use client";

import { Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { common } from "@/i18n/common";
import { api, sendOrQueue, usePoll } from "@/lib/offline";
import { fmtTime } from "@/lib/time";
import type { MessageView } from "@/lib/types";
import { useApp } from "./providers";

const copy = {
  ar: { empty: "لا رسائل بعد. أخبرهم متى تصل.", emptyOwner: "لا رسائل بعد. أخبره أين يجدك.", placeholder: "اكتب رسالة", send: "أرسل" },
  fr: {
    empty: "Aucun message. Dites-leur quand vous arrivez.",
    emptyOwner: "Aucun message. Dites-lui où vous trouver.",
    placeholder: "Votre message",
    send: "Envoyer",
  },
  en: {
    empty: "Aucun message. Dites-leur quand vous arrivez.",
    emptyOwner: "Aucun message. Dites-lui où vous trouver.",
    placeholder: "Votre message",
    send: "Envoyer",
  }
};

/** Private thread between one donor and one family. Nobody sees a phone number here. */
export function Thread({ caseId, donorId, owner }: { caseId: string; donorId?: string; owner?: boolean }) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const [messages, setMessages] = useState<MessageView[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const url = `/api/cases/${caseId}/messages`;

  const load = useCallback(async () => {
    try {
      const r = await api<{ messages: MessageView[] }>(donorId ? `${url}?donor=${donorId}` : url);
      setMessages((old) => (old.length === r.messages.length ? old : r.messages));
    } catch {
      // Keep what is on screen; the next poll will try again.
    }
  }, [url, donorId]);
  usePoll(load, 6000);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    const key = crypto.randomUUID();
    setText("");
    setMessages((m) => [...m, { id: key, mine: true, body, createdAt: new Date().toISOString() }]);
    try {
      const r = await sendOrQueue<{ messages: MessageView[] }>({ key, kind: "message", url, body: { body, idempotencyKey: key, donorId } });
      if (r.queued) say(common[locale].queued, "info");
      else if (r.data) setMessages(r.data.messages);
    } catch (error) {
      setMessages((m) => m.filter((x) => x.id !== key));
      setText(body);
      fail(error);
    }
  }

  return (
    <div className="rounded-2xl bg-rose p-3 sm:p-4">
      <div className="flex max-h-72 min-h-24 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {!messages.length && <p className="m-auto px-4 text-center text-ink-2">{owner ? t.emptyOwner : t.empty}</p>}
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2 ${m.mine ? "self-end bg-teal text-white" : "self-start bg-white"}`}>
            <p dir="auto" className="whitespace-pre-wrap break-words">
              {m.body}
            </p>
            <p className={`text-xs ${m.mine ? "text-white/80" : "text-ink-3"}`} suppressHydrationWarning>
              {fmtTime(m.createdAt)}
            </p>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input
          className="control"
          dir="auto"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
        />
        <button type="submit" className="btn btn-teal !px-4" disabled={!text.trim()} aria-label={t.send}>
          <Send className="size-5 rtl:-scale-x-100" />
        </button>
      </form>
    </div>
  );
}
