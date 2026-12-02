import type { Page } from "@playwright/test";

// The share links (FR-070) are copied to the clipboard. The Chromium
// projects grant the clipboard permissions (playwright.config.ts) and read
// the real clipboard back. Playwright has no clipboard permissions for
// WebKit, and Safari asks the user before a page reads the clipboard, so in
// WebKit an init script keeps what the app passes to writeText instead.

declare global {
  interface Window {
    /** The last text the app copied, in WebKit only (recordCopies). */
    e2eCopied?: string;
  }
}

/**
 * In WebKit, replaces navigator.clipboard.writeText with one that keeps the
 * text and resolves, before the page loads. Call it before the first goto.
 */
export async function recordCopies(
  page: Page,
  browserName: string,
): Promise<void> {
  if (browserName === "chromium") {
    return;
  }
  await page.addInitScript(() => {
    navigator.clipboard.writeText = (text: string) => {
      window.e2eCopied = text;
      return Promise.resolve();
    };
  });
}

/** What the app copied last: the real clipboard in Chromium. */
export async function copiedText(
  page: Page,
  browserName: string,
): Promise<string> {
  return browserName === "chromium"
    ? page.evaluate(() => navigator.clipboard.readText())
    : page.evaluate(() => window.e2eCopied ?? "");
}
