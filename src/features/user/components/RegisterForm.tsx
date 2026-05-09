"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { useTranslations } from "@/lib/i18n";
import { FormError } from "@/components/common/FormError";
import { registerAction } from "../server/auth-actions";

export function RegisterForm() {
  const { t } = useTranslations();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    try {
      const result = await registerAction(name, email, password, confirmPassword);

      if (result.success) {
        toast.success("登録が完了しました。ログインしてください。");
        router.push("/login");
      } else {
        setError(
          typeof result.error === "string"
            ? result.error
            : result.error?.message || t("registration.failed")
        );
      }
    } catch {
      setError(t("registration.failed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{t("registration.title")}</CardTitle>
        <CardDescription>{t("registration.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError message={error || undefined} />

          <div className="space-y-2">
            <Label htmlFor="name">
              ユーザー名
              <span
                className="text-destructive ml-0.5"
                aria-label={t("accessibility.required")}
              >
                *
              </span>
            </Label>
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="表示名を入力してください"
              required
              disabled={isLoading}
              aria-required="true"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">
              {t("login.email")}
              <span
                className="text-destructive ml-0.5"
                aria-label={t("accessibility.required")}
              >
                *
              </span>
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder={t("login.emailPlaceholder")}
              required
              disabled={isLoading}
              aria-required="true"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">
              パスワード
              <span
                className="text-destructive ml-0.5"
                aria-label={t("accessibility.required")}
              >
                *
              </span>
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="********"
              required
              disabled={isLoading}
              aria-required="true"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">
              パスワード（確認）
              <span
                className="text-destructive ml-0.5"
                aria-label={t("accessibility.required")}
              >
                *
              </span>
            </Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="********"
              required
              disabled={isLoading}
              aria-required="true"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "登録中..." : "登録"}
          </Button>

          <p className="text-xs text-muted-foreground text-center leading-relaxed">
            {t("registration.termsAgreePrefix")}
            <Link href="/terms" className="text-primary hover:underline">
              {t("registration.termsLink")}
            </Link>
            {t("registration.termsConnector")}
            <Link href="/privacy" className="text-primary hover:underline">
              {t("registration.privacyLink")}
            </Link>
            {t("registration.termsIncludingCookie", { cookie: "" }).split("{cookie}")[0]}
            <Link href="/cookies" className="text-primary hover:underline">
              {t("registration.cookieLink")}
            </Link>
            {t("registration.termsIncludingCookie", { cookie: "" }).split("{cookie}")[1]}
            {t("registration.termsAgreeSuffix")}
          </p>
        </form>
      </CardContent>
      <CardFooter className="flex justify-center">
        <p className="text-sm text-muted-foreground">
          {t("registration.alreadyHaveAccount")}{" "}
          <Link href="/login" className="text-primary hover:underline">
            {t("common.login")}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
