import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "@/app/admin/actions";
import "./admin-workspace.css";

type AdminShellProps = {
  activePage: "dashboard" | "products" | "orders" | "banners";
  eyebrow?: string;
  title: string;
  description?: string;
  userEmail?: string | null;
  displayName: string;
  children: ReactNode;
};
const navItems = [
  { label: "Табло", href: "/admin", key: "dashboard" },
  { label: "Продукти", href: "/admin/products", key: "products" },
  { label: "Поръчки", href: "/admin/orders", key: "orders" },
  { label: "Банери", href: "/admin/banners", key: "banners" },
] as const;

export default function AdminShell({activePage,title,description,userEmail,displayName,children}: AdminShellProps) {
  return (
    <main className="admin-workspace">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-logo" aria-label="SKY MUSIC BG – табло"><Image src="/sky-music-logo-dark-header.png" width={993} height={219} alt="SKY MUSIC BG"/></Link>
        <span className="admin-sidebar-label">Администрация</span>
        <nav aria-label="Административна навигация">{navItems.map(item=><Link key={item.key} href={item.href} prefetch={false} aria-current={item.key===activePage?"page":undefined} className={item.key===activePage?"active":""}>{item.label}</Link>)}</nav>
        <div className="admin-sidebar-bottom"><Link href="/" prefetch={false} target="_blank" rel="noopener noreferrer">Към магазина ↗</Link><form action={signOut}><button type="submit">Изход</button></form></div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div><div className="admin-account"><strong>{displayName}</strong>{userEmail&&<small>{userEmail}</small>}</div></header>
        <section className="admin-content">{children}</section>
      </div>
    </main>
  );
}
