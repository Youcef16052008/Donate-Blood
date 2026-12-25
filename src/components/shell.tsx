"use client";

import { Bell, CalendarHeart, CloudOff, Droplets, Hospital, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { common, errorText } from "@/i18n/common";
import { otherLocale, type Locale } from "@/lib/locale";
import { api, flushQueue, localDb, useOnline, usePoll, useQueue } from "@/lib/offline";
import { Logo } from "./bag";
import { useApp } from "./providers";

const copy = {
  ar: {
    urgent: "الحالات العاجلة",
    centres: "مراكز الدم",
    drives: "حملات التبرّع",
    eligibility: "هل يمكنني التبرّع؟",
    clubs: "النوادي",
    post: "أطلب دمًا",
    me: "حسابي",
    desk: "مكتب العمل",
    admin: "الإدارة",
    alerts: "التنبيهات",
    signIn: "دخول",
    home: "الرئيسية",
    tabs: { urgent: "عاجل", centres: "المراكز", post: "أطلب دمًا", drives: "الحملات", me: "حسابي" },
    main: "التنقل الرئيسي",
    offline: "وضع عدم الاتصال — بيانات محفوظة. ما تراه محفوظ على هاتفك.",
    waiting: (n: number) => `${n === 1 ? "إجراء واحد ينتظر" : n === 2 ? "إجراءان ينتظران" : `${n} إجراءات تنتظر`} الشبكة`,
    fresh: "وصلك تنبيه جديد.",
    failed: "لم يُقبل إجراء محفوظ:",
    discard: "تجاهل",
    sendNow: "أرسل الآن",
  },
  fr: {
    urgent: "Cas urgents",
    centres: "Centres de sang",
    drives: "Collectes",
    eligibility: "Puis-je donner ?",
    clubs: "Clubs",
    post: "Demander du sang",
    me: "Mon compte",
    desk: "Espace équipe",
    admin: "Administration",
    alerts: "Alertes",
    signIn: "Connexion",
    home: "Accueil",
    tabs: { urgent: "Urgent", centres: "Centres", post: "Demander", drives: "Collectes", me: "Compte" },
    main: "Navigation principale",
    offline: "Mode hors ligne — données en cache. Ce que vous voyez est enregistré sur votre téléphone.",
    waiting: (n: number) => `${n} action${n > 1 ? "s" : ""} en attente du réseau`,
    fresh: "Nouvelle alerte reçue.",
    failed: "Une action enregistrée a été refusée :",
    discard: "Ignorer",
    sendNow: "Envoyer",
  },
};

function LanguageSwitch() {
  const { locale } = useApp();
  const pathname = usePathname();
  const target: Locale = otherLocale(locale);
  const href = `/${target}${pathname.replace(/^\/(ar|fr)/, "")}`;
  return (
    <a
      href={href}
      hrefLang={target}
      lang={target}
      onClick={(e) => {
        document.cookie = `hz_lang=${target}; path=/; max-age=31536000; samesite=lax`;
        // Keep the current filters when switching language.
        e.currentTarget.href = href + window.location.search;
      }}
      className="grid h-11 min-w-11 place-items-center rounded-xl px-2.5 font-semibold text-ink-2 hover:bg-rose hover:text-ink"
    >
      {target === "fr" ? "FR" : "عربي"}
    </a>
  );
}

/** Keeps the bell honest while the app stays open, and says so when something new arrives. */
function useUnread(start: number, signedIn: boolean) {
  const { locale, say } = useApp();
  const [unread, setUnread] = useState(start);
  const seen = useRef(start);
  const check = useCallback(async () => {
    if (!signedIn) return;
    try {
      const r = await api<{ unread: number }>("/api/alerts?count=1");
      if (r.unread > seen.current) say(copy[locale].fresh, "info");
      seen.current = r.unread;
      setUnread(r.unread);
    } catch {
      // Offline. The next check will catch up.
    }
  }, [signedIn, locale, say]);
  usePoll(check, 25_000);
  return unread;
}

export function Header() {
  const { locale, viewer } = useApp();
  const t = copy[locale];
  const unread = useUnread(viewer?.unread ?? 0, Boolean(viewer));
  const pathname = usePathname();
  const path = pathname.replace(/^\/(ar|fr)/, "");
  // Teams get their own shortcuts, so the header drops the two links the footer also carries.
  const links = [
    ["/urgent", t.urgent],
    ["/centres", t.centres],
    ["/drives", t.drives],
    ...(viewer?.hasDesk
      ? []
      : [
          ["/eligibility", t.eligibility],
          ["/clubs", t.clubs],
        ]),
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="wrap flex h-16 items-center gap-2 lg:h-[4.75rem] lg:gap-5">
        <Link
          href={`/${locale}`}
          className="me-auto flex items-center gap-2.5 rounded-lg xl:me-2"
          aria-label={`${common[locale].brand}, ${t.home}`}
        >
          <Logo className="h-10 w-[30px] lg:h-11 lg:w-[33px]" />
          <span className="num whitespace-nowrap text-xl font-bold lg:text-[1.4rem]" dir={locale === "ar" ? "rtl" : "ltr"}>
            {locale === "ar" ? "حياة" : "Hayat"}
            <span className="text-teal">{locale === "ar" ? " DZ" : "DZ"}</span>
          </span>
        </Link>
        <nav aria-label={t.main} className="hidden flex-1 items-center gap-0.5 xl:flex">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={`/${locale}${href}`}
              aria-current={path.startsWith(href) ? "page" : undefined}
              className="whitespace-nowrap rounded-xl px-2.5 py-2.5 2xl:px-3.5 font-medium text-ink-2 transition-colors hover:text-ink aria-[current=page]:text-crimson"
            >
              {label}
            </Link>
          ))}
        </nav>
        <LanguageSwitch />
        {viewer?.hasDesk && (
          <Link href={`/${locale}/desk`} className="btn btn-soft btn-sm whitespace-nowrap max-sm:hidden">
            {t.desk}
          </Link>
        )}
        {viewer?.role === "super_admin" && (
          <Link href={`/${locale}/admin`} className="btn btn-soft btn-sm whitespace-nowrap max-sm:hidden">
            {t.admin}
          </Link>
        )}
        {viewer ? (
          <>
            <Link
              href={`/${locale}/alerts`}
              className="relative grid size-11 place-items-center rounded-xl hover:bg-rose"
              aria-label={`${t.alerts} (${unread})`}
            >
              <Bell className="size-[22px]" />
              {unread > 0 && (
                <span className="num absolute end-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1 text-[11px] font-bold leading-none text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <Link
              href={`/${locale}/me`}
              className="grid size-11 place-items-center rounded-xl hover:bg-rose max-xl:hidden"
              aria-label={t.me}
            >
              <UserRound className="size-[22px]" />
            </Link>
          </>
        ) : (
          <Link href={`/${locale}/login`} className="btn btn-line btn-sm">
            {t.signIn}
          </Link>
        )}
        <Link href={`/${locale}/urgent/new`} className="btn btn-primary btn-sm whitespace-nowrap max-xl:hidden">
          <Plus className="size-[18px]" aria-hidden="true" />
          {t.post}
        </Link>
      </div>
    </header>
  );
}

export function TabBar() {
  const { locale } = useApp();
  const t = copy[locale].tabs;
  const path = usePathname().replace(/^\/(ar|fr)/, "");
  const tabs = [
    { href: "/urgent", label: t.urgent, Icon: Droplets },
    { href: "/centres", label: t.centres, Icon: Hospital },
    { href: "/urgent/new", label: t.post, Icon: Plus, main: true },
    { href: "/drives", label: t.drives, Icon: CalendarHeart },
    { href: "/me", label: t.me, Icon: UserRound },
  ];
  return (
    <nav
      aria-label={copy[locale].main}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] xl:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map(({ href, label, Icon, main }) => {
          const on = main ? path === href : path.startsWith(href) && !(href === "/urgent" && path === "/urgent/new");
          return (
            <li key={href}>
              <Link
                href={`/${locale}${href}`}
                aria-current={on ? "page" : undefined}
                className="flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-ink-2 aria-[current=page]:text-crimson"
              >
                <span
                  className={main ? "grid h-8 w-12 place-items-center rounded-xl bg-crimson text-white" : "grid h-8 place-items-center"}
                >
                  <Icon className="size-[22px]" aria-hidden="true" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Tells people what is saved, what is waiting and what was refused. Hidden when all is well. */
export function SyncBar() {
  const { locale, say } = useApp();
  const t = copy[locale];
  const online = useOnline();
  const queue = useQueue();
  const waiting = queue.filter((q) => !q.error || q.error === "unauthorized");
  const refused = queue.find((q) => q.error && q.error !== "unauthorized");
  if (online && !queue.length) return null;
  return (
    <div role="status" className="bg-honey-soft text-honey-ink">
      <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-[15px] font-medium">
        <CloudOff className="size-5 shrink-0" aria-hidden="true" />
        {!online && <span>{t.offline}</span>}
        {waiting.length > 0 && <span>{t.waiting(waiting.length)}</span>}
        {online && waiting.length > 0 && (
          <button type="button" className="font-bold underline underline-offset-4" onClick={() => void flushQueue()}>
            {t.sendNow}
          </button>
        )}
        {refused && (
          <span>
            {t.failed} {errorText(locale, refused.error!)}{" "}
            <button
              type="button"
              className="font-bold underline underline-offset-4"
              onClick={() =>
                void localDb()
                  ?.queue.delete(refused.seq!)
                  .catch(() => say(errorText(locale, "server"), "bad"))
              }
            >
              {t.discard}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
