import "next-auth";

type Plan = "FREE" | "BASIC" | "PREMIUM";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      plan?: Plan;
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string | null;
    image?: string | null;
    plan?: Plan;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    plan?: Plan;
  }
}
