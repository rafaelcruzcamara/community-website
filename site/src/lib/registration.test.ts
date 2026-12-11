import { expect, it } from "vitest";
import { registrationState } from "./registration";

it("respects exact timestamp boundaries and civil date end of day", () => {
  const url = "https://example.org/inscricao";
  expect(
    registrationState(
      url,
      "2030-05-12T10:00:00-04:00",
      "",
      new Date("2030-05-12T13:59:59Z"),
    ).open,
  ).toBe(false);
  expect(
    registrationState(
      url,
      "2030-05-12T10:00:00-04:00",
      "",
      new Date("2030-05-12T14:00:00Z"),
    ).open,
  ).toBe(true);
  expect(
    registrationState(url, "", "2030-05-12", new Date("2030-05-13T03:59:59Z"))
      .open,
  ).toBe(true);
  expect(
    registrationState(url, "", "2030-05-12", new Date("2030-05-13T04:00:00Z"))
      .open,
  ).toBe(false);
  expect(registrationState("#", "", "").open).toBe(false);
  expect(registrationState(url, "bad", "").open).toBe(false);
});
