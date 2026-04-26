import type { NextAuthConfig } from "next-auth";

/**
 * Edge Runtime対応の認証設定
 * ミドルウェアで使用する場合はこちらを使用
 */
export const authEdgeConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};
