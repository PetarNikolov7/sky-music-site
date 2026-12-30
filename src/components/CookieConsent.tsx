"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getConsent, subscribeConsent, saveConsent, trackPage, stopAnalytics, subscribeStoreLinks,
  OPEN_COOKIE_SETTINGS, type ConsentChoice,
} from "@/lib/analytics";

export default function CookieConsent({ pathname }: { pathname: string }) {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => "unset" as const);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [error, setError] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    // Hydration marker: don't flash a banner before reading saved preferences.
    const timer = window.setTimeout(() => setHydrated(true), 0);
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, open);
    return () => { window.clearTimeout(timer); window.removeEventListener(OPEN_COOKIE_SETTINGS, open); };
  }, []);

  useEffect(() => {
    if (admin || consent !== "granted") stopAnalytics(consent !== "granted");
    else trackPage(pathname);
  }, [admin, consent, pathname]);

  useEffect(() => {
    if (!admin && consent === "granted") return subscribeStoreLinks();
  }, [admin, consent]);

  function choose(choice: ConsentChoice) {
    const saved = saveConsent(choice);
    setError(!saved);
    if (saved) setSettingsOpen(false);
  }

  if (admin || !hydrated || (!settingsOpen && consent !== "unset" && !error)) return null;

  return (
    <section aria-label="Настройки за бисквитки"
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[120] mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 text-[#10203a] shadow-[0_12px_60px_#10203a30] sm:inset-x-6 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Вашият избор за бисквитки</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
            Необходимите технологии осигуряват работата на магазина.
            С Ваше съгласие използваме Google Analytics, за да измерваме посещенията
            и да подобряваме сайта. Рекламно проследяване не е включено.
          </p>
          <Link href="/cookies" className="mt-2 inline-block text-sm font-semibold text-[#174de9] underline underline-offset-2">
            Политика за бисквитки
          </Link>
          {settingsOpen && <p className="mt-2 text-xs text-slate-600">Текущ избор: {consent === "granted" ? "Разрешени аналитични" : consent === "denied" ? "Само необходими" : "Няма избран"}</p>}
          {error && <p role="status" className="mt-2 text-sm text-red-700">Не успяхме да запазим предпочитанието. Аналитиката остава изключена.</p>}
        </div>
        <div className="grid shrink-0 gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <button type="button" onClick={() => choose("denied")}
            className="rounded-lg border border-[#174de9] bg-white px-5 py-3 text-sm font-bold text-[#174de9] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174de9]">
            Само необходими
          </button>
          <button type="button" onClick={() => choose("granted")}
            className="rounded-lg border border-[#174de9] bg-white px-5 py-3 text-sm font-bold text-[#174de9] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174de9]">
            Разрешавам аналитични
          </button>
          {settingsOpen && consent !== "unset" && <button type="button" onClick={() => setSettingsOpen(false)}
            className="rounded-lg px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:col-span-2 lg:col-span-1">
            Затвори без промяна
          </button>}
        </div>
      </div>
    </section>
  );
}
