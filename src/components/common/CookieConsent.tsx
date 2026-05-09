"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/lib/i18n";

const COOKIE_CONSENT_KEY = "cookie-consent";
const CONSENT_CHANGE_EVENT = "cookie-consent-change";

const consentListeners = new Set<() => void>();

function subscribeConsent(listener: () => void) {
  consentListeners.add(listener);
  const onCustom = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === COOKIE_CONSENT_KEY) listener();
  };
  window.addEventListener(CONSENT_CHANGE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    consentListeners.delete(listener);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

function getConsentSnapshot(): string | null {
  return localStorage.getItem(COOKIE_CONSENT_KEY);
}

function getConsentServerSnapshot(): string | null {
  // SSR では「同意済」と見なし、クライアント hydration 後に実値で再判定する。
  // これを返さないと SSR/CSR で異なる出力になり hydration mismatch を起こす。
  return "pending";
}

function persistConsent(value: "accepted" | "declined") {
  localStorage.setItem(COOKIE_CONSENT_KEY, value);
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

export function CookieConsent() {
  const { t } = useTranslations();
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot
  );

  if (consent !== null) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t shadow-lg">
      <div className="container mx-auto px-4 py-4 sm:py-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">
              {t("cookieConsent.message")}
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => persistConsent("declined")}
              className="flex-1 sm:flex-none"
            >
              {t("cookieConsent.decline")}
            </Button>
            <Button
              size="sm"
              onClick={() => persistConsent("accepted")}
              className="flex-1 sm:flex-none"
            >
              {t("cookieConsent.accept")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
