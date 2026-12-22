import type { Metadata } from "next";
import { EventForm } from "@/components/events/EventForm";

export const metadata: Metadata = {
  title: "Novo Evento | Painel Editorial — Missão Servos",
};

export default function NewEventPage() {
  return <EventForm mode="create" />;
}
