import type { Metadata } from "next";
import type { ReactNode } from "react";
import { absoluteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "Поръчка и доставка",
  description: "Изпратете заявка за поръчка към SKY MUSIC BG.",
  alternates: { canonical: absoluteUrl("/request") },
  robots: { index: false, follow: true },
};
export default function RequestLayout({ children }: { children: ReactNode }) { return children; }
