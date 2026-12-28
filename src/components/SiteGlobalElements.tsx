"use client";

import { usePathname } from "next/navigation";
import FloatingContactChat from "@/components/FloatingContactChat";
import CookieConsent from "@/components/CookieConsent";
import SiteFooter from "@/components/SiteFooter";

export default function SiteGlobalElements() {
  const pathname = usePathname();

  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) {
    return <CookieConsent pathname={pathname} />;
  }

  return (
    <>
      <SiteFooter />
      <CookieConsent pathname={pathname} />
      <FloatingContactChat key={pathname} showLauncher={!pathname.startsWith("/products/")} />
    </>
  );
}
