"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, MousePointer2, Pencil, ShieldCheck, Users, Zap } from "lucide-react";
import { useTranslations } from "@/lib/i18n";

export function LandingContent() {
  const { t } = useTranslations();

  return (
    <div className="flex flex-col bg-background">
      <section className="relative isolate min-h-[calc(100svh-9rem)] overflow-hidden px-4 py-14 md:py-20">
        <Image
          src="/brand/landing-hero.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="absolute inset-0 -z-20 object-cover object-center"
          aria-hidden="true"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_srgb,var(--background)_90%,transparent)_36%,color-mix(in_srgb,var(--background)_56%,transparent)_70%,transparent_100%)]" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-36 bg-gradient-to-t from-background to-transparent" />

        <div className="container mx-auto flex min-h-[calc(100svh-16rem)] items-center">
          <div className="max-w-2xl space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-sm font-medium text-primary shadow-sm backdrop-blur">
              <MousePointer2 className="h-4 w-4" aria-hidden="true" />
              {t("landing.hero.badge")}
            </div>

            <div className="space-y-5">
              <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-6xl">
                {t("landing.hero.title")}
              </h1>
              <p className="max-w-xl text-lg leading-8 text-muted-foreground md:text-xl">
                {t("landing.hero.subtitle")}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/register">
                <Button size="lg" className="w-full px-8 text-base sm:w-auto">
                  {t("landing.hero.cta")}
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="w-full bg-background/80 px-8 text-base backdrop-blur sm:w-auto">
                  {t("landing.hero.ctaLogin")}
                </Button>
              </Link>
            </div>

            <div className="grid max-w-xl grid-cols-3 gap-3 pt-2">
              <div className="rounded-lg border bg-background/75 p-3 shadow-sm backdrop-blur">
                <Pencil className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
                <p className="text-sm font-medium">{t("landing.features.drawing.title")}</p>
              </div>
              <div className="rounded-lg border bg-background/75 p-3 shadow-sm backdrop-blur">
                <Users className="mb-2 h-4 w-4 text-sky-600" aria-hidden="true" />
                <p className="text-sm font-medium">{t("landing.features.collaboration.title")}</p>
              </div>
              <div className="rounded-lg border bg-background/75 p-3 shadow-sm backdrop-blur">
                <Zap className="mb-2 h-4 w-4 text-amber-500" aria-hidden="true" />
                <p className="text-sm font-medium">{t("landing.features.fast.title")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20">
        <div className="container max-w-5xl mx-auto">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              {t("landing.features.title")}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {t("landing.hero.subtitle")}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-primary/20 shadow-sm">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 ring-1 ring-primary/20" aria-hidden="true">
                  <Pencil className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>{t("landing.features.drawing.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t("landing.features.drawing.description")}
                </p>
              </CardContent>
            </Card>

            <Card className="border-sky-200 shadow-sm dark:border-sky-900/60">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-sky-100 flex items-center justify-center mb-4 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:ring-sky-900" aria-hidden="true">
                  <Users className="w-6 h-6 text-sky-600 dark:text-sky-300" />
                </div>
                <CardTitle>{t("landing.features.collaboration.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t("landing.features.collaboration.description")}
                </p>
              </CardContent>
            </Card>

            <Card className="border-amber-200 shadow-sm dark:border-amber-900/60">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center mb-4 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:ring-amber-900" aria-hidden="true">
                  <Zap className="w-6 h-6 text-amber-600 dark:text-amber-300" />
                </div>
                <CardTitle>{t("landing.features.fast.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t("landing.features.fast.description")}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="border-y bg-muted/35 px-4 py-16">
        <div className="container mx-auto grid max-w-5xl gap-4 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-background p-2 text-primary ring-1 ring-border">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold">{t("landing.details.comments.title")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("landing.details.comments.description")}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-background p-2 text-sky-600 ring-1 ring-border">
              <MousePointer2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold">{t("landing.details.cursors.title")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("landing.details.cursors.description")}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-background p-2 text-amber-600 ring-1 ring-border">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-semibold">{t("landing.details.permissions.title")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("landing.details.permissions.description")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:py-20">
        <div className="container mx-auto max-w-2xl text-center space-y-6">
          <h2 className="text-3xl font-bold tracking-tight">{t("landing.cta.title")}</h2>
          <Link href="/register">
            <Button size="lg" className="px-8 text-base">
              {t("landing.cta.button")}
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
