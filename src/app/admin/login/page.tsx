import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "../components/admin-workspace.css";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { login } from "./actions";

type AdminLoginPageProps = {
  searchParams: Promise<{
    error?: string;
    signedOut?: string;
  }>;
};

export const metadata: Metadata = {
  title: "Admin вход",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: adminProfile } = await supabase
      .from("admin_profiles")
      .select("active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminProfile?.active) {
      redirect("/admin");
    }
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <Link href="/" className="admin-login-logo"><Image src="/sky-music-logo-dark-header.png" width={993} height={219} alt="SKY MUSIC BG" priority/></Link>
        <h1>Вход в администрацията</h1>
        <p className="admin-muted">Управление на магазина и поръчките.</p>
        {params.error && <p role="alert" className="admin-warning">{params.error}</p>}
        {params.signedOut && <p role="status" className="admin-notice">Излязохте успешно.</p>}
        <form action={login} className="admin-login-form">
          <label htmlFor="admin-email">Имейл<input id="admin-email" name="email" type="email" autoComplete="username" required/></label>
          <label htmlFor="admin-password">Парола<input id="admin-password" name="password" type="password" autoComplete="current-password" required/></label>
          <button type="submit" className="admin-btn primary">Вход</button>
        </form>
        <Link href="/" className="admin-login-back">← Към магазина</Link>
      </section>
    </main>
  );
}
