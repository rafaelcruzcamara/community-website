import type { APIRoute } from "astro";
import { getCmsBootstrap, getCmsMode } from "../services/cms";

export const GET: APIRoute = async () => {
  const mode = getCmsMode();
  let generatedAt: string | null = null;

  if (mode === "remote") {
    const bootstrap = await getCmsBootstrap();
    generatedAt = bootstrap.generatedAt;
  }

  return new Response(
    JSON.stringify({
      mode,
      generatedAt,
      builtAt: new Date().toISOString(),
    }),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
    },
  );
};
