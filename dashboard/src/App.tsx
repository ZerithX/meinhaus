import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { supabase } from "./lib/supabase";
import LoginPage from "./pages/LoginPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import OrdersPage from "./pages/OrdersPage";

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isArtisan, setIsArtisan] = useState<boolean>();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsArtisan(undefined); return; }
    supabase.from("profiles").select("role").eq("id", session.user.id).single()
      .then(({ data }) => setIsArtisan(data?.role === "artisan"));
  }, [session]);

  if (session === undefined) return <p className="container">Memuat…</p>;
  if (!session) return <LoginPage />;
  if (isArtisan === undefined) return <p className="container">Memuat…</p>;
  if (!isArtisan) {
    return (
      <div className="container">
        <p>Akun ini belum terdaftar sebagai mitra pengrajin. Hubungi admin.</p>
        <button className="secondary" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <header className="topbar">
        <Link to="/"><strong>Dashboard Mitra</strong></Link>
        <button className="secondary" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
