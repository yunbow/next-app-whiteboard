import { LoginForm } from "@/features/user/components/LoginForm";

export const metadata = {
  title: "Login | Whiteboard",
  description: "Sign in to your Whiteboard account",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <LoginForm />
    </div>
  );
}
