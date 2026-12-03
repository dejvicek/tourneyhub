import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { i18n } from "@/i18n";
import { LANGUAGE_STORAGE_KEY } from "@/i18n/language";
import { renderAt } from "@/test/renderApp";

// jsdom lacks the pointer-capture and scrolling methods Radix calls.
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
  Element.prototype.scrollIntoView = () => undefined;
});

describe("App", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("shows the home page in the shell", () => {
    renderAt("/");

    expect(
      screen.getByRole("link", { name: "TourneyHub" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Welcome to TourneyHub" }),
    ).toBeInTheDocument();
  });

  it("switches the texts to Czech and remembers the choice", async () => {
    const user = userEvent.setup();
    renderAt("/");

    await user.click(screen.getByRole("combobox", { name: /Language/ }));
    await user.click(await screen.findByRole("option", { name: "Čeština" }));

    expect(
      await screen.findByRole("heading", {
        name: "Vítejte v aplikaci TourneyHub",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Jazyk/ })).toHaveTextContent(
      "CS",
    );
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("cs");
    expect(document.documentElement.lang).toBe("cs");
  });

  it("shows the not-found page for an unknown route", () => {
    renderAt("/no/such/page");

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to the home page" }),
    ).toHaveAttribute("href", "/");
  });
});
