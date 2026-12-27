"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  BRAND_LOGO_COLUMNS,
  BRAND_LOGO_ROWS,
  brandLogoIndex,
} from "@/data/brandLogos";

const featuredBrands = [
  "Yamaha", "Korg", "Roland", "Kurzweil", "AKG", "Shure", "RØDE", "Wharfedale",
  "Alesis", "Pearl", "Aria", "PRS Guitars", "Line 6", "FBT", "Mackie", "Midas",
  "Moog", "Presonus", "Universal Audio", "RCF", "Fishman", "Vandoren", "GEWA", "Bespeco",
];

const priority = new Map(featuredBrands.map((name, index) => [name.toLowerCase(), index]));
const PREVIEW_COUNT = 24;

export default function BrandGrid({ brands }: { brands: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const ordered = [...brands].sort((a, b) => {
    const rank = (name: string) => priority.get(name.toLowerCase()) ?? (brandLogoIndex.has(name.toLowerCase()) ? 100 : 200);
    return rank(a) - rank(b) || a.localeCompare(b, "bg");
  });

  if (!ordered.length) return null;
  const visible = expanded ? ordered : ordered.slice(0, PREVIEW_COUNT);

  return (
    <section id="brands" className="store-brands">
      <div className="store-heading store-brands-heading">
        <h2>Марки</h2>
        {ordered.length > PREVIEW_COUNT && (
          <button type="button" ref={toggleRef} className="store-brands-toggle" aria-expanded={expanded} aria-controls="store-brand-grid" onClick={() => setExpanded(value => !value)}>
            {expanded ? "Покажи по-малко" : `Всички ${ordered.length} марки`}
            <span aria-hidden="true" className={expanded ? "is-expanded" : ""}>⌄</span>
          </button>
        )}
      </div>
      <div id="store-brand-grid" className="store-brand-grid">
        {visible.map(brand => {
          const index = brandLogoIndex.get(brand.toLowerCase());
          return (
            <Link
              key={brand}
              href={"/products?brand=" + encodeURIComponent(brand)}
              className="store-brand-tile"
              aria-label={`Продукти от ${brand}`}
              title={brand}
            >
              {index !== undefined ? (
                <span
                  className="store-brand-logo"
                  aria-hidden="true"
                  style={{
                    backgroundSize: `${BRAND_LOGO_COLUMNS * 100}% ${BRAND_LOGO_ROWS * 100}%`,
                    backgroundPosition: `${index % BRAND_LOGO_COLUMNS * 100 / Math.max(1, BRAND_LOGO_COLUMNS - 1)}% ${Math.floor(index / BRAND_LOGO_COLUMNS) * 100 / Math.max(1, BRAND_LOGO_ROWS - 1)}%`,
                  }}
                />
              ) : (
                <span className="store-brand-name">{brand}</span>
              )}
            </Link>
          );
        })}
      </div>
      {expanded && ordered.length > PREVIEW_COUNT && (
        <button type="button" className="store-brands-bottom-toggle" aria-expanded={expanded} aria-controls="store-brand-grid" onClick={() => {
          setExpanded(false);
          toggleRef.current?.focus({ preventScroll: true });
          document.getElementById("brands")?.scrollIntoView({ block: "start" });
        }}>
          Покажи по-малко
          <span aria-hidden="true" className="is-expanded">⌄</span>
        </button>
      )}
    </section>
  );
}
