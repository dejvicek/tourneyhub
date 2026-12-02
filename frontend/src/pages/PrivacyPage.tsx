import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { cn } from "@/lib/utils";

/** A build-time value, or undefined when it is unset or blank. */
function configured(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-display-section">{title}</h2>
      {children}
    </section>
  );
}

/**
 * FR-101: who the data controller is, what is stored, why, for how long,
 * what rights people have, and that a share link makes players' names and
 * results public (FR-102); cookies (FR-103), erasure (FR-104) and EU hosting
 * (FR-100). The controller and the contact belong to the instance: they come
 * from VITE_PRIVACY_CONTROLLER and VITE_PRIVACY_CONTACT at build time.
 */
export function PrivacyPage() {
  const { t } = useTranslation();
  const controller = configured(import.meta.env.VITE_PRIVACY_CONTROLLER);
  const contact = configured(import.meta.env.VITE_PRIVACY_CONTACT);
  const text = "text-body-md";

  return (
    <article className="space-y-6">
      <DocumentTitle screen={t("privacy.title")} />
      <header className="space-y-2">
        <h1 className="font-display text-display-title">
          {t("privacy.title")}
        </h1>
        <p className="text-body-lg text-muted-foreground">
          {t("privacy.lead")}
        </p>
      </header>
      <Section title={t("privacy.controller.heading")}>
        <p className={text}>
          {controller === undefined
            ? t("privacy.controller.unnamed")
            : t("privacy.controller.named", { controller })}
        </p>
        {contact !== undefined && (
          <p className={text}>{t("privacy.controller.contact", { contact })}</p>
        )}
      </Section>
      <Section title={t("privacy.stored.heading")}>
        <ul className={cn("list-disc space-y-1 pl-5", text)}>
          <li>{t("privacy.stored.accounts")}</li>
          <li>{t("privacy.stored.leagues")}</li>
          <li>{t("privacy.stored.security")}</li>
          <li>{t("privacy.stored.logs")}</li>
          <li>{t("privacy.stored.admin")}</li>
        </ul>
      </Section>
      <Section title={t("privacy.why.heading")}>
        <p className={text}>{t("privacy.why.body")}</p>
        <p className={text}>{t("privacy.why.legalBasis")}</p>
      </Section>
      <Section title={t("privacy.duration.heading")}>
        <p className={text}>{t("privacy.duration.body")}</p>
      </Section>
      <Section title={t("privacy.shareLink.heading")}>
        <p className={text}>{t("privacy.shareLink.body")}</p>
      </Section>
      <Section title={t("privacy.rights.heading")}>
        <p className={text}>{t("privacy.rights.body")}</p>
        <ul className={cn("list-disc space-y-1 pl-5", text)}>
          <li>{t("privacy.rights.organizers")}</li>
          <li>{t("privacy.rights.players")}</li>
        </ul>
        <p className={text}>{t("privacy.rights.complaint")}</p>
      </Section>
      <Section title={t("privacy.cookies.heading")}>
        <p className={text}>{t("privacy.cookies.body")}</p>
      </Section>
      <Section title={t("privacy.hosting.heading")}>
        <p className={text}>{t("privacy.hosting.body")}</p>
      </Section>
    </article>
  );
}
