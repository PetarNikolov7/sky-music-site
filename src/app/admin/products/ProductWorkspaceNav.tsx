import Link from "next/link";

const sections = [
  ["edit", "Данни"],
  ["images", "Снимки"],
  ["specs", "Характеристики"],
  ["preview", "Преглед"],
] as const;
export default function ProductWorkspaceNav({productId,active}:{productId:string;active:typeof sections[number][0]}){
  return <nav className="admin-product-tabs" aria-label="Управление на продукта">
    <Link href="/admin/products" className="admin-product-back">← Продукти</Link>
    {sections.map(([key,label])=><Link key={key} href={"/admin/products/"+encodeURIComponent(productId)+"/"+key} prefetch={false} aria-current={key===active?"page":undefined} className={key===active?"active":undefined}>{label}</Link>)}
  </nav>;
}
