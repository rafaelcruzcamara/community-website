import { UuidSchema } from "@missao-servos/contracts";
import { z } from "zod";

export const RollbackBlockInputSchema = z
  .object({
    revisionId: UuidSchema,
  })
  .strict();

export type RollbackBlockInput = z.infer<typeof RollbackBlockInputSchema>;
