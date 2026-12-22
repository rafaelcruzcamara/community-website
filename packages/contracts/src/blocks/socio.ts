import { z } from "zod";
import { PublicMediaRefSchema, SafeHttpsUrlSchema } from "../common";
import { CarouselSlideSchema } from "./home";

export const SocioHeroBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().min(1).max(220),
    lead: z.string().trim().min(1).max(420),
  })
  .strict();

export const SocioFrutosBlockSchema = z
  .object({
    slides: z.array(CarouselSlideSchema).min(1).max(12),
  })
  .strict();

export const SocioPixBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(260),
    keyLabel: z.string().trim().min(1).max(60),
    keyValue: z.string().trim().min(1).max(120),
    beneficiary: z.string().trim().min(1).max(140),
    qrImage: PublicMediaRefSchema,
    qrAlt: z.string().trim().min(1).max(220),
  })
  .strict();

export const SocioPillarSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(360),
  })
  .strict();

export const SocioPilaresBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(180),
    items: z.tuple([SocioPillarSchema, SocioPillarSchema, SocioPillarSchema]),
  })
  .strict();

const ALLOWED_SOCIO_FORM_HOSTS = new Set([
  "formsubmit.co",
  "www.formsubmit.co",
  "servosdoespiritosanto.com",
  "admin.servosdoespiritosanto.com",
]);

const SocioFormActionSchema = SafeHttpsUrlSchema.refine((value) => {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.port === "" &&
      (ALLOWED_SOCIO_FORM_HOSTS.has(host) ||
        host.endsWith(".servosdoespiritosanto.com"))
    );
  } catch {
    return false;
  }
}, "Use um endereço HTTPS autorizado (FormSubmit ou domínio oficial da Missão Servos).");

export const SocioFormularioBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().trim().min(1).max(260),
    action: SocioFormActionSchema,
    nextUrl: SafeHttpsUrlSchema,
    subject: z.string().trim().min(1).max(120),
    disclaimer: z.string().trim().min(1).max(420),
    submitLabel: z.string().trim().min(1).max(60),
  })
  .strict();

export const SocioPageBlocksSchema = z
  .object({
    hero: SocioHeroBlockSchema,
    frutos: SocioFrutosBlockSchema,
    pix: SocioPixBlockSchema,
    pilares: SocioPilaresBlockSchema,
    formulario: SocioFormularioBlockSchema,
  })
  .strict();

export type SocioPageBlocks = z.infer<typeof SocioPageBlocksSchema>;
