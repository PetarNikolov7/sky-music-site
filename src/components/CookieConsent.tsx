"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, Suspense, type FormEvent } from "react";
import { getMarketingConsent, subscribeMarketingConsent, saveMarketingConsent, stopMeta, trackMetaPage } from "@/lib/metaPixel";
import {
  getConsent, subscribeConsent, saveConsent, trackPage, stopAnalytics, subscribeStoreLinks,
  OPEN_COOKIE_SETTINGS, type ConsentChoice,
} from "@/lib/analytics";

function MarketingRoute({ pathname, marketing }: { pathname: string; marketing: ReturnType<typeof getMarketingConsent> }) {
  const search = useSearchParams();
  useEffect(() => {
    const refresh = () => {
      if (marketing !== "granted") stopMeta(true);
      else trackMetaPage(pathname);
    };
    refresh();
    window.addEventListener("hashchange", refresh);
    return () => window.removeEventListener("hashchange", refresh);
  }, [pathname, search, marketing]);
  return null;
}

export default function CookieConsent({ pathname }: { pathname: string }) {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => "unset" as const);
  const marketing = useSyncExternalStore(subscribeMarketingConsent, getMarketingConsent, () => "unset" as const);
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

  function choose(choice: ConsentChoice, marketingChoice: ConsentChoice) {
    const savedAnalytics = saveConsent(choice);
    const savedMarketing = saveMarketingConsent(marketingChoice);
    const saved = savedAnalytics && savedMarketing;
    if (!saved) { saveConsent("denied"); saveMarketingConsent("denied"); }
    setError(!saved);
    if (saved) setSettingsOpen(false);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    choose(data.has("analytics") ? "granted" : "denied", data.has("marketing") ? "granted" : "denied");
  }

  const tracker = <Suspense fallback={null}><MarketingRoute pathname={pathname} marketing={marketing} /></Suspense>;
  if (admin || !hydrated || (!settingsOpen && consent !== "unset" && marketing !== "unset" && !error)) return tracker;

  return (<>
    {tracker}
    <section aria-label="Настройки за бисквитки"
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[120] mx-auto max-w-5xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-[#10203a] shadow-[0_12px_60px_#10203a30] sm:inset-x-6 sm:p-6"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Вашият избор за бисквитки</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
            Необходимите технологии осигуряват работата на магазина.
            С Ваше съгласие използваме Google Analytics, за да измерваме посещенията
            и да подобряваме сайта. Отделно можете да разрешите Meta Pixel за измерване и персонализиране на реклами във Facebook и Instagram.
          </p>
          <Link href="/cookies" className="mt-2 inline-block text-sm font-semibold text-[#174de9] underline underline-offset-2">
            Политика за бисквитки
          </Link>
          {error && <p role="status" className="mt-2 text-sm text-red-700">Не успяхме да запазим предпочитанието. Незадължителното проследяване остава изключено.</p>}
        </div>
        <div className="grid gap-2 sm:grid-cols-2" key={consent + ":" + marketing + ":" + settingsOpen}>
          <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-semibold"><input name="analytics" type="checkbox" defaultChecked={consent === "granted"} className="h-5 w-5 accent-[#174de9]"/> Аналитични (Google Analytics)</label>
          <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-semibold"><input name="marketing" type="checkbox" defaultChecked={marketing === "granted"} className="h-5 w-5 accent-[#174de9]"/> Маркетингови (Meta Pixel)</label>
        </div>
        <div className="grid shrink-0 gap-2 sm:grid-cols-3">
          <button type="button" onClick={() => choose("denied", "denied")}
            className="rounded-lg border border-[#174de9] bg-white px-5 py-3 text-sm font-bold text-[#174de9] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174de9]">
            Само необходими
          </button>
          <button type="button" onClick={() => choose("granted", "granted")}
            className="rounded-lg border border-[#174de9] bg-white px-5 py-3 text-sm font-bold text-[#174de9] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174de9]">
            Разрешавам всички
          </button>
          <button type="submit" className="rounded-lg border border-[#174de9] bg-white px-5 py-3 text-sm font-bold text-[#174de9] hover:bg-blue-50">Запази избора</button>
          {settingsOpen && consent !== "unset" && marketing !== "unset" && <button type="button" onClick={() => setSettingsOpen(false)}
            className="rounded-lg px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:col-span-3">
            Затвори без промяна
          </button>}
        </div>
      </form>
    </section>
  </>);
}
