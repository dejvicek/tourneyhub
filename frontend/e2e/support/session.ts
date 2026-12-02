import { expect, type Page } from "@playwright/test";

import type { Organizer } from "./api";

/** Logs the organizer in through the login screen; it opens My leagues. */
export async function logIn(page: Page, organizer: Organizer): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(organizer.email);
  await page.getByLabel("Password", { exact: true }).fill(organizer.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/leagues");
}
