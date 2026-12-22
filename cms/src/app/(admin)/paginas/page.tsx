import type { Metadata } from "next";
import { PagesOverview } from "@/components/editor/PagesOverview";

export const metadata: Metadata = {
  title: "Páginas do Site | Painel Editorial — Missão Servos",
};

export default function PagesListPage() {
  return <PagesOverview />;
}
