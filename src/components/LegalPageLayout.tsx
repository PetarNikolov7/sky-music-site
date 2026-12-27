import type { ReactNode } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

type LegalPageLayoutProps = {
  eyebrow: string;
  title: string;
  intro: string;
  updatedAt?: string;
  children: ReactNode;
};

const informationLinks = [
  {
    label: "Общи условия",
    href: "/terms",
  },
  {
    label: "Политика за поверителност (GDPR)",
    href: "/privacy",
  },
  {
    label: "Политика за бисквитки",
    href: "/cookies",
  },
  {
    label: "Доставка и плащане",
    href: "/delivery-payment",
  },
  {
    label: "Отказ, връщане и рекламации",
    href: "/returns-claims",
  },
];

export default function LegalPageLayout({
  eyebrow,
  title,
  intro,
  updatedAt = "27 май 2026 г.",
  children,
}: LegalPageLayoutProps) {
  return (
    <main className="storefront info-view">
      <SiteHeader activePage="information" />
      <section className="store-shell info-shell">

        <section className="info-intro">
          <div className="info-hero">
            <nav
              aria-label="Навигация"
              className="catalog-breadcrumb info-breadcrumb"
            >
              <Link href="/" className="transition hover:text-[#174de9]">
                Начало
              </Link>

              <span aria-hidden="true">/</span>

              <span className="font-bold text-[#174de9]">{eyebrow}</span>
            </nav>

            <p className="info-eyebrow">
              {eyebrow}
            </p>

            <h1 className="info-title">
              {title}
            </h1>

            <p className="info-lead">
              {intro}
            </p>

            <p className="info-updated">
              Последна актуализация: {updatedAt}
            </p>
          </div>
        </section>

        <section className="info-content">
          <div className="info-grid">
            <aside className="info-aside">
              <div className="info-sidebar">
                <p className="info-sidebar-heading">
                  Информация
                </p>

                <nav
                  aria-label="Информационни страници"
                  className="info-links"
                >
                  {informationLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={link.label === title ? "page" : undefined}
                      className={
                        link.label === title
                          ? "info-link selected"
                          : "info-link"
                      }
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>
            </aside>

            <article className="info-article">
              {children}
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}