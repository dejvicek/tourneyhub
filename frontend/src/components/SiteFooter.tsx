import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";

/** The footer of every page: the link to the Privacy page (FR-101). */
export function SiteFooter({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <footer className={cn("border-t px-4 py-2", className)}>
      <Link
        to={paths.privacy}
        className="inline-flex min-h-11 items-center text-body-sm text-muted-foreground underline underline-offset-4"
      >
        {t("privacy.link")}
      </Link>
    </footer>
  );
}
