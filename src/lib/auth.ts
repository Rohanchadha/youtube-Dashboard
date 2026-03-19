import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { getDb } from "@/lib/db/client";
import { oauthTokens } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/youtube.readonly",
            "https://www.googleapis.com/auth/yt-analytics.readonly",
          ].join(" "),
          access_type: "offline",
          prompt: "consent", // Force refresh token on every login
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ account }) {
      if (account?.provider === "google" && account.refresh_token) {
        const db = getDb();
        await db
          .insert(oauthTokens)
          .values({
            googleAccountId: "primary",
            accessToken: account.access_token ?? null,
            refreshToken: account.refresh_token,
            expiresAt: account.expires_at ?? null,
            scopes: account.scope ?? null,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: oauthTokens.googleAccountId,
            set: {
              accessToken: account.access_token ?? null,
              refreshToken: account.refresh_token,
              expiresAt: account.expires_at ?? null,
              scopes: account.scope ?? null,
              updatedAt: new Date(),
            },
          });
      }
      return true;
    },
    async session({ session, token }) {
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
});
