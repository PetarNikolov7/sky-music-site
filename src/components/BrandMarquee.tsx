import { brandLogoIndex, brandLogoStyle, featuredBrands } from "@/data/brandLogos";

export default function BrandMarquee({ brands }: { brands: string[] }) {
  const available = new Set(brands.map(brand => brand.toLowerCase()));
  // The hero strip is decorative. Use only confirmed logos of brands in our catalogue.
  const logos = featuredBrands.flatMap(brand => {
    const key = brand.toLowerCase();
    const index = brandLogoIndex.get(key);
    return available.has(key) && index !== undefined ? [{ brand, index }] : [];
  });

  if (logos.length === 0) return null;
  const animate = logos.length >= 10;

  return (
    <div className={`store-brand-marquee${animate ? "" : " is-static"}`} aria-hidden="true">
      <div className="store-brand-marquee-track">
        {(animate ? [0, 1] : [0]).map(copy => (
          <div className="store-brand-marquee-group" key={copy}>
            {logos.map(({ brand, index }) => (
              <span className="store-brand-marquee-item" key={brand}>
                <span className="store-brand-logo" style={brandLogoStyle(index)} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
