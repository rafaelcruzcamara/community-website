import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Entrar | MISES · CMS",
};

export default function LoginPage() {
  return (
    <main className="login-page">
      <div className="login-panel">
        <section aria-labelledby="login-title">
          <p className="mb-2 font-semibold">Missão Servos · CMS</p>
          <h1
            id="login-title"
            className="mb-8 text-3xl font-bold tracking-tight"
          >
            Entrar no painel
          </h1>
          <LoginForm />
        </section>
        <div className="login-art" aria-hidden="true" />
      </div>
    </main>
  );
}
