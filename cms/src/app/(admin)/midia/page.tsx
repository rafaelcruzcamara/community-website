import type { Metadata } from "next";
import { MediaLibraryView } from "@/components/media/MediaLibraryView";

export const metadata: Metadata = {
  title: "Biblioteca de Mídia | Painel Editorial — Missão Servos",
};

export default function MediaPage() {
  return <MediaLibraryView />;
}
