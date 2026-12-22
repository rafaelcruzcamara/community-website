import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Painel Editorial | Missão Servos do Espírito Santo",
  description:
    "Plataforma de gestão de conteúdo, anúncios, mídia e eventos da Missão Servos do Espírito Santo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={montserrat.variable}>
      <body className="min-h-screen bg-[var(--gray-bg)] font-sans text-[var(--text)] antialiased">
        {children}
      </body>
    </html>
  );
}
