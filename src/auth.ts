import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      handle: string | null;
    } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET || "dev-only-flechazo-auth-secret-change-in-prod",
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  pages: {
    signIn: "/",
    error: "/",
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google" || !account.providerAccountId) {
        return false;
      }

      const email = profile?.email?.toLowerCase().trim();
      if (!email) return false;

      const googleId = account.providerAccountId;
      const displayName =
        (typeof profile?.name === "string" && profile.name.trim()) ||
        email.split("@")[0] ||
        "Usuario";
      const avatarUrl =
        typeof profile?.picture === "string" ? profile.picture : null;

      try {
        const db = getDb();
        const [existing] = await db
          .select()
          .from(users)
          .where(eq(users.googleId, googleId))
          .limit(1);

        if (existing) {
          await db
            .update(users)
            .set({
              email,
              displayName,
              avatarUrl,
              updatedAt: new Date(),
            })
            .where(eq(users.id, existing.id));
        } else {
          await db
            .insert(users)
            .values({
              googleId,
              email,
              displayName,
              avatarUrl,
            })
            .onConflictDoUpdate({
              target: users.email,
              set: {
                googleId,
                displayName,
                avatarUrl,
                updatedAt: new Date(),
              },
            });
        }
        return true;
      } catch (err) {
        console.error("[auth] Error upserting user on signIn:", err);
        return false;
      }
    },

    async jwt({ token, account, trigger }) {
      if (account?.provider === "google" && account.providerAccountId) {
        try {
          const db = getDb();
          const [dbUser] = await db
            .select({ id: users.id, handle: users.handle })
            .from(users)
            .where(eq(users.googleId, account.providerAccountId))
            .limit(1);

          if (dbUser) {
            token.userId = dbUser.id;
            token.handle = dbUser.handle;
          }
        } catch (err) {
          console.error("[auth] Error loading user in jwt callback:", err);
        }
      } else if (trigger === "update" && typeof token.userId === "string") {
        try {
          const db = getDb();
          const [dbUser] = await db
            .select({ handle: users.handle })
            .from(users)
            .where(eq(users.id, token.userId))
            .limit(1);
          if (dbUser) {
            token.handle = dbUser.handle;
          }
        } catch {
          // ignore
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.userId === "string" ? token.userId : "";
        session.user.handle =
          typeof token.handle === "string" ? token.handle : null;
      }
      return session;
    },
  },
});
