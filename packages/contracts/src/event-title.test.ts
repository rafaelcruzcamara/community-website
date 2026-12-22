import { expect, it } from "vitest";
import { CreateEventInputSchema, UpdateEventInputSchema } from "./events";

it("distingue limpar o nome de omitir o campo ao editar", () => {
  expect(CreateEventInputSchema.parse({ slug: "evento-1" }).title).toBe("");
  expect(UpdateEventInputSchema.parse({ title: "   " })).toEqual({ title: "" });
  expect(UpdateEventInputSchema.parse({})).toEqual({});
  expect(UpdateEventInputSchema.parse({ title: " Missa " }).title).toBe("Missa");
  expect(UpdateEventInputSchema.safeParse({ title: "ab" }).success).toBe(false);
});
