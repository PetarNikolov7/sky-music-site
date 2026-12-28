"use client";

import CatalogQuickSearch from "@/components/CatalogQuickSearch";
import type { SearchProduct } from "@/lib/catalog/searchSuggestions";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { catalogCategories } from "@/data/products";

type SiteHeaderProps = {
  categories?: typeof catalogCategories;
  searchProducts?: SearchProduct[];
  activePage?: "home" | "products" | "request" | "information";
};

function makeCategoryLink(category: string) {
  return `/products?category=${encodeURIComponent(category)}`;
}

function makeSubcategoryLink(category: string, subcategory: string) {
  return `/products?category=${encodeURIComponent(
    category,
  )}&subcategory=${encodeURIComponent(subcategory)}`;
}

export default function SiteHeader({ activePage = "home", categories = catalogCategories, searchProducts }: SiteHeaderProps) {
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);
  const [hoveredCategoryName, setHoveredCategoryName] = useState<string | null>(
    null,
  );

  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const categoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeCategory = categories.find((category) => category.name === hoveredCategoryName) ?? categories[0];

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
      if (categoryTimer.current !== null) clearTimeout(categoryTimer.current);
    };
  }, []);


  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileProductsOpen, setMobileProductsOpen] = useState(false);
  const [mobileCategoryName, setMobileCategoryName] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMobileMenu();
      }
    }

    const desktop = window.matchMedia("(min-width: 1024px)");
    function handleResize() { if (desktop.matches) closeMobileMenu(); }
    desktop.addEventListener("change", handleResize);
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
      desktop.removeEventListener("change", handleResize);
    };
  }, [mobileMenuOpen]);

  function navigationClass(active: boolean) {
    return active
      ? "text-white"
      : "text-slate-300 transition hover:text-white";
  }

  const cancelMenuClose = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const cancelCategorySwitch = useCallback(() => {
    if (categoryTimer.current !== null) {
      clearTimeout(categoryTimer.current);
      categoryTimer.current = null;
    }
  }, []);

  function openProductsMenu() {
    cancelMenuClose();
    setProductsMenuOpen(true);
  }

  const closeProductsMenu = useCallback(() => {
    cancelMenuClose();
    cancelCategorySwitch();
    setProductsMenuOpen(false);
    setHoveredCategoryName(null);
  }, [cancelMenuClose, cancelCategorySwitch]);

  useEffect(() => {
    if (!productsMenuOpen) return;

    function handleOutsidePointer(event: PointerEvent) {
      if (!desktopMenuRef.current?.contains(event.target as Node)) {
        closeProductsMenu();
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => document.removeEventListener("pointerdown", handleOutsidePointer);
  }, [productsMenuOpen, closeProductsMenu]);


  function scheduleMenuClose() {
    cancelMenuClose();
    cancelCategorySwitch();
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      if (!desktopMenuRef.current?.contains(document.activeElement)) {
        closeProductsMenu();
      }
    }, 250);
  }

  function previewCategory(categoryName: string) {
    cancelCategorySwitch();
    categoryTimer.current = setTimeout(() => {
      categoryTimer.current = null;
      setHoveredCategoryName(categoryName);
    }, 150);
  }

  function selectCategory(categoryName: string) {
    cancelCategorySwitch();
    setHoveredCategoryName(categoryName);
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
    setMobileProductsOpen(false);
    setMobileCategoryName(null);
  }

  function toggleMobileMenu() {
    setMobileProductsOpen(true);
    setMobileMenuOpen(true);
  }

  function toggleMobileProducts() {
    setMobileProductsOpen((current) => {
      const next = !current;

      if (!next) {
        setMobileCategoryName(null);
      }

      return next;
    });
  }

  function toggleMobileCategory(categoryName: string) {
    setMobileCategoryName((current) =>
      current === categoryName ? null : categoryName,
    );
  }

  return (
    <>
      <div className="site-service-strip" aria-label="Информация за магазина">
        <div className="site-service-inner">
          <div className="site-service-item">
            <strong>Магазин в Бургас</strong>
            <span>ул. Георги Баев 23</span>
          </div>
          <div className="site-service-item">
            <strong>Доставка в България</strong>
            <span>Еконт и Спиди</span>
          </div>
          <div className="site-service-item">
            <strong>Помощ при избор</strong>
            <a href="tel:+359884211761">0884 211 761</a>
          </div>
        </div>
      </div>
      <header className="site-header sticky top-0 z-50 border-b border-white/10 py-4">
        <div className="site-header-inner mx-auto flex items-center justify-between gap-4">
          <Link
            href="/"
            onClick={closeMobileMenu}
            className="flex min-w-0 items-center gap-4"
          >
            <div className="flex h-12 w-40 shrink-0 items-center justify-center overflow-hidden sm:h-14 sm:w-52 lg:w-56">
              <Image
                src="/sky-music-logo-dark-header.png"
                alt="SKY MUSIC BG logo"
                width={360}
                height={120}
                className="h-auto w-full object-contain"
                priority
              />
            </div>

            <div className="hidden xl:block">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                Музикален магазин
              </p>

              <p className="text-sm font-bold text-slate-300">
                Инструменти · Студио · Аксесоари
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium lg:flex">
            <Link href="/" className={navigationClass(activePage === "home")}>
              Начало
            </Link>

            <div
              ref={desktopMenuRef}
              className="relative"
              onMouseEnter={openProductsMenu}
              onMouseLeave={scheduleMenuClose}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) closeProductsMenu();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.currentTarget.querySelector<HTMLAnchorElement>("a")?.focus();
                  closeProductsMenu();
                }
              }}
            >
              <Link
                href="/products"
                onFocus={openProductsMenu}
                onClick={closeProductsMenu}
                aria-expanded={productsMenuOpen}
                aria-controls="header-catalog-menu"
                className={`flex items-center gap-2 ${navigationClass(
                  activePage === "products" || productsMenuOpen,
                )}`}
              >
                Продукти

                <span
                  className={`text-xs transition duration-200 ${
                    productsMenuOpen ? "rotate-180 text-sky-300" : ""
                  }`}
                >
                  ▾
                </span>
              </Link>

              <div
                id="header-catalog-menu"
                inert={!productsMenuOpen}
                className={`header-menu-bridge ${productsMenuOpen ? "is-open" : ""}`}
              >
                <div className="header-catalog-dropdown">
                  <div className="header-menu-categories" aria-label="Категории в каталога">
                    <div className="header-menu-category-list">
                      {categories.map((category) => {
                        const active = category.name === activeCategory?.name;
                        return (
                          <Link
                            key={category.name}
                            href={makeCategoryLink(category.name)}
                            onMouseEnter={() => previewCategory(category.name)}
                            onMouseLeave={cancelCategorySwitch}
                            onFocus={() => selectCategory(category.name)}
                            onClick={closeProductsMenu}
                            onKeyDown={(event) => {
                              if (event.key === "ArrowRight") {
                                event.preventDefault();
                                const firstSubcategory = desktopMenuRef.current?.querySelector<HTMLAnchorElement>(".header-menu-subcategory-list a");
                                (firstSubcategory ?? desktopMenuRef.current?.querySelector<HTMLAnchorElement>(".header-category-all"))?.focus();
                              }
                            }}
                            aria-expanded={active}
                            aria-controls="header-subcategory-panel"
                            className={active ? "header-category-link is-active" : "header-category-link"}
                          >
                            {category.name}
                            <span aria-hidden>›</span>
                          </Link>
                        );
                      })}
                    </div>
                    <Link href="/products" onClick={closeProductsMenu} className="header-all-categories">
                      Всички категории →
                    </Link>
                  </div>
                  <section
                    id="header-subcategory-panel"
                    className="header-menu-subcategories"
                    aria-label={activeCategory?.name ?? "Подкатегории"}
                    onMouseEnter={cancelCategorySwitch}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowLeft") {
                        event.preventDefault();
                        desktopMenuRef.current?.querySelector<HTMLAnchorElement>(".header-category-link.is-active")?.focus();
                      }
                    }}
                  >
                    {activeCategory && (
                      <>
                        <div className="header-menu-panel-heading">
                          <h2>{activeCategory.name}</h2>
                          <Link href={makeCategoryLink(activeCategory.name)} onClick={closeProductsMenu} className="header-category-all">
                            Виж всички →
                          </Link>
                        </div>
                        <div key={activeCategory.name} className="header-menu-subcategory-list" data-category-submenu={activeCategory.name}>
                          {activeCategory.subcategories.map((subcategory) => (
                            <Link
                              key={subcategory}
                              href={makeSubcategoryLink(activeCategory.name, subcategory)}
                              onClick={closeProductsMenu}
                              className="header-subcategory-link"
                            >
                              {subcategory}
                            </Link>
                          ))}
                        </div>
                      </>
                    )}
                  </section>
                </div>
              </div>
            </div>

            <Link href="/#brands" className={navigationClass(false)}>
              Марки
            </Link>

            <Link href="/#contact" className={navigationClass(false)}>
              Контакти
            </Link>

            <Link
              href="/request"
              className={navigationClass(activePage === "request")}
            >
              Поръчка / доставка
            </Link>
          </nav>

          <div className="mobile-header-actions lg:hidden">
          <Link href="/products" className="mobile-catalog-shortcut" onClick={closeMobileMenu}>Каталог</Link>
          <button
            type="button"
            onClick={toggleMobileMenu}
            aria-label="Отворете менюто"
            aria-expanded={mobileMenuOpen}
            className="flex h-12 w-12 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 transition hover:bg-white/10 lg:hidden"
          >
            <span className="h-0.5 w-5 bg-white" />
            <span className="h-0.5 w-5 bg-white" />
            <span className="h-0.5 w-5 bg-white" />
          </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-site-menu fixed inset-0 z-[100] flex flex-col bg-white text-[#10203a] lg:hidden">
          <div className="shrink-0 bg-[#0b182f] border-b border-white/10 px-5 py-4 md:px-8">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <Link
                href="/"
                onClick={closeMobileMenu}
                className="flex h-12 w-40 items-center overflow-hidden sm:h-14 sm:w-52"
              >
                <Image
                  src="/sky-music-logo-dark-header.png"
                  alt="SKY MUSIC BG logo"
                  width={360}
                  height={120}
                  className="h-auto w-full object-contain"
                  priority
                />
              </Link>

              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Затворете менюто"
                className="relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:bg-white/10"
              >
                <span className="absolute h-0.5 w-6 rotate-45 bg-white" />
                <span className="absolute h-0.5 w-6 -rotate-45 bg-white" />
              </button>
            </div>
          </div>

          <nav className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-8">
            <div className="mx-auto grid max-w-7xl gap-2">
              {searchProducts ? <CatalogQuickSearch products={searchProducts} className="mobile-menu-search" inputId="mobile-menu-query" labelClassName="sr-only" buttonClassName="store-btn-primary" placeholder="Търси продукт или марка" onNavigate={closeMobileMenu}/> : <form className="mobile-menu-search" action="/products" role="search">
                <label htmlFor="mobile-menu-query" className="sr-only">Търсене в каталога</label>
                <input id="mobile-menu-query" name="q" type="search" placeholder="Търси продукт или марка" required maxLength={120}/>
                <button type="submit" className="store-btn-primary">Търси</button>
              </form>}
              <Link
                href="/"
                onClick={closeMobileMenu}
                className={
                  activePage === "home"
                    ? "rounded-lg border border-[#c6d6ff] bg-[#e8efff] px-5 py-4 font-bold text-[#174de9]"
                    : "rounded-lg border border-[#e0e6f0] bg-white px-5 py-4 font-bold text-[#10203a] hover:bg-[#f4f7fc]"
                }
              >
                Начало
              </Link>

              <div className="rounded-lg border border-[#e0e6f0] bg-white">
                <button
                  type="button"
                  onClick={toggleMobileProducts}
                  aria-expanded={mobileProductsOpen}
                  className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left font-bold text-[#10203a]"
                >
                  <span>Продукти</span>

                  <span
                    className={`text-sm text-[#174de9] transition ${
                      mobileProductsOpen ? "rotate-180" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {mobileProductsOpen && (
                  <div className="border-t border-[#e0e6f0] p-3">
                    <Link
                      href="/products"
                      onClick={closeMobileMenu}
                      className="mb-3 block rounded-lg bg-[#edf3ff] px-4 py-3 text-sm font-bold text-[#174de9] transition hover:bg-[#dce8ff]"
                    >
                      Всички категории →
                    </Link>

                    <div className="grid gap-1">
                      {categories.map((category) => {
                        const expanded =
                          mobileCategoryName === category.name;

                        return (
                          <div key={category.name}>
                            <button
                              type="button"
                              onClick={() =>
                                toggleMobileCategory(category.name)
                              }
                              aria-expanded={expanded}
                              className={
                                expanded
                                  ? "flex w-full cursor-pointer items-center justify-between rounded-lg bg-[#e8efff] px-4 py-3 text-left text-sm font-bold text-[#174de9]"
                                  : "flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-left text-sm font-bold text-[#10203a] transition hover:bg-[#f4f7fc]"
                              }
                            >
                              <span>{category.name}</span>

                              <span
                                className={`text-[#174de9] transition ${
                                  expanded ? "rotate-90" : ""
                                }`}
                              >
                                ›
                              </span>
                            </button>

                            {expanded && (
                              <div className="mx-2 mb-3 mt-1 rounded-lg border border-[#e0e6f0] bg-[#f7f9fc] p-2">
                                <Link
                                  href={makeCategoryLink(category.name)}
                                  onClick={closeMobileMenu}
                                  className="mb-2 block rounded-lg border border-[#d6e2fc] bg-white px-3 py-3 text-sm font-bold text-[#174de9]"
                                >
                                  Всички в {category.name} →
                                </Link>

                                {category.subcategories.map((subcategory) => (
                                  <Link
                                    key={subcategory}
                                    href={makeSubcategoryLink(
                                      category.name,
                                      subcategory,
                                    )}
                                    onClick={closeMobileMenu}
                                    className="block rounded-lg px-3 py-2.5 text-sm text-[#42516d] transition hover:bg-[#e8efff] hover:text-[#174de9]"
                                  >
                                    {subcategory}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/#brands"
                onClick={closeMobileMenu}
                className="rounded-lg border border-[#e0e6f0] bg-white px-5 py-4 font-bold text-[#10203a] hover:bg-[#f4f7fc]"
              >
                Марки
              </Link>

              <Link
                href="/#contact"
                onClick={closeMobileMenu}
                className="rounded-lg border border-[#e0e6f0] bg-white px-5 py-4 font-bold text-[#10203a] hover:bg-[#f4f7fc]"
              >
                Контакти
              </Link>

              <Link
                href="/request"
                onClick={closeMobileMenu}
                className={
                  activePage === "request"
                    ? "rounded-lg border border-[#c6d6ff] bg-[#e8efff] px-5 py-4 font-bold text-[#174de9]"
                    : "rounded-lg border border-[#e0e6f0] bg-white px-5 py-4 font-bold text-[#10203a] hover:bg-[#f4f7fc]"
                }
              >
                Поръчка / доставка
              </Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
