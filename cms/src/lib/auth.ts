import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { schema } from "@/db/schema";
import { getAuthEnv } from "./env";

function createAuthInstance() {
  const env = getAuthEnv();
  const isHttps = env.BETTER_AUTH_URL.startsWith("https://");
  const db = getDb();

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema: {
        users: schema.users,
        sessions: schema.sessions,
        accounts: schema.accounts,
        verifications: schema.verifications,
      },
    }),
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [user] = await db
              .select({ isActive: schema.users.isActive })
              .from(schema.users)
              .where(eq(schema.users.id, session.userId))
              .limit(1);

            if (!user || user.isActive !== true) {
              throw new APIError("FORBIDDEN", {
                message: "Esta conta foi desativada e não pode iniciar sessão.",
              });
            }

            return { data: session };
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: ["owner", "editor"],
          required: false,
          defaultValue: "editor",
          input: false,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    advanced: {
      database: {
        generateId: "uuid",
      },
      useSecureCookies: isHttps,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
      },
    },
    plugins: [nextCookies()],
  });
}

export type CmsAuth = ReturnType<typeof createAuthInstance>;

let cachedAuth: CmsAuth | undefined;

export function getAuth(): CmsAuth {
  cachedAuth ??= createAuthInstance();
  return cachedAuth;
}
