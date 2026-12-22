import { LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { GlassIcon } from "@/components/ui/glass-icon";

export const metadata: Metadata = {
  title: "Entrar | Missão Servos · CMS",
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col justify-center px-5 py-12">
      <div className="glass-blur mb-6 flex items-center gap-4 rounded-[22px] p-5">
        <GlassIcon icon={LayoutDashboard} tone="gold" size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Entrar
          </h1>
          <p className="text-sm text-[#b9c0d2]">Missão Servos · CMS</p>
        </div>
      </div>
      <LoginForm />
    </main>
  );
}
