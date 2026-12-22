import type { Metadata } from "next";
import { EventsListView } from "@/components/events/EventsListView";

export const metadata: Metadata = {
  title: "Eventos | Painel Editorial — Missão Servos",
};

export default function EventsListPage() {
  return <EventsListView />;
}
