import { z } from "zod";

export const USER_ROLES = ["owner", "editor"] as const;
export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const CreateInvitationInputSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email("Informe um e-mail válido.").max(160)),
    role: UserRoleSchema,
  })
  .strict();

export type CreateInvitationInput = z.infer<typeof CreateInvitationInputSchema>;

export const AcceptInvitationInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Informe seu nome completo (mínimo 2 caracteres).")
      .max(120, "O nome deve ter no máximo 120 caracteres."),
    password: z
      .string()
      .min(10, "A senha deve ter pelo menos 10 caracteres.")
      .max(128, "A senha deve ter no máximo 128 caracteres."),
  })
  .strict();

export type AcceptInvitationInput = z.infer<typeof AcceptInvitationInputSchema>;

export const UpdateUserInputSchema = z
  .object({
    role: UserRoleSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.role !== undefined || data.isActive !== undefined,
    "Informe ao menos uma alteração (papel ou status).",
  );

export type UpdateUserInput = z.infer<typeof UpdateUserInputSchema>;

export const InviteTokenParamSchema = z
  .string()
  .trim()
  .regex(
    /^[A-Za-z0-9_-]{20,128}$/,
    "Link de convite inválido.",
  );

export const UuidParamSchema = z.uuid("Identificador inválido.");
