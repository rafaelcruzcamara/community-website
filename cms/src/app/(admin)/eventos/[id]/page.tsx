import type { Metadata } from "next";
import { EventForm } from "@/components/events/EventForm";

export const metadata: Metadata = {
  title: "Editar Evento | Painel Editorial — Missão Servos",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEventPage({ params }: PageProps) {
  const { id } = await params;
  return <EventForm mode="edit" eventId={id} />;
}
