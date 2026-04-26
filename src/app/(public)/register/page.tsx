import { RegisterForm } from "@/features/user/components/RegisterForm";

export const metadata = {
  title: "Sign Up | Whiteboard",
  description: "Create a new Whiteboard account",
};

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <RegisterForm />
    </div>
  );
}
