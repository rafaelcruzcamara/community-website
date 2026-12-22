import type { Metadata } from "next";
import { AdsManager } from "@/components/ads/AdsManager";

export const metadata: Metadata = {
  title: "Anúncios e Banners | Painel Editorial — Missão Servos",
};

export default function AdsPage() {
  return <AdsManager />;
}
