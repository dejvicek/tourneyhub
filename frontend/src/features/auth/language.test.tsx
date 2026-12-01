import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generatePath } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { setAccessToken } from "@/api/token";
import { i18n } from "@/i18n";
import { LANGUAGE_OPTIONS } from "@/i18n/language";
import { paths } from "@/lib/paths";
import { TEST_SHARE_TOKEN } from "@/test/fake/ids";
import { OTHER_ORGANIZER_ID } from "@/test/fake/seedOutside";
import { outsideDb } from "@/test/fake/store";
import { renderAt } from "@/test/renderApp";
import { server } from "@/test/server";

// jsdom lacks the pointer-capture and scrolling methods Radix calls.
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
  Element.prototype.scrollIntoView = () => undefined;
});

const patchedMe: string[] = [];
const listen = ({ request }: { request: Request }) => {
  if (
    request.method === "PATCH" &&
    new URL(request.url).pathname === "/api/v1/me"
  ) {
    patchedMe.push(request.url);
  }
};

describe("FR-081: the language is saved to the organizer's account", () => {
  beforeEach(async () => {
    patchedMe.length = 0;
    server.events.on("request:start", listen);
    localStorage.clear();
    setAccessToken(null);
    await i18n.changeLanguage("en");
  });
  afterEach(() => {
    server.events.removeListener("request:start", listen);
  });

  it("Q41: the dropdown lists the languages of the one list", async () => {
    const user = userEvent.setup();
    renderAt(paths.myLeagues);

    await user.click(await screen.findByRole("combobox", { name: "Language" }));

    const options = within(await screen.findByRole("listbox")).getAllByRole(
      "option",
    );
    expect(options.map((option) => option.textContent)).toEqual(
      LANGUAGE_OPTIONS.map((option) => option.label),
    );
  });

  it("Q16: choosing Czech as an organizer sends PATCH /me and switches the UI", async () => {
    const user = userEvent.setup();
    renderAt(paths.myLeagues);

    await user.click(await screen.findByRole("combobox", { name: "Language" }));
    await user.click(await screen.findByRole("option", { name: "Čeština" }));

    expect(
      await screen.findByRole("combobox", { name: "Jazyk" }),
    ).toHaveTextContent("CS");
    await waitFor(() => {
      expect(patchedMe).toHaveLength(1);
    });
    const saved = outsideDb().accounts.find(
      (account) => account.user.id === outsideDb().signedInUserId,
    );
    expect(saved?.user.language).toBe("cs");
    expect(i18n.resolvedLanguage).toBe("cs");
  });

  it("Q16: after login the language saved on the account is applied", async () => {
    outsideDb().signedInUserId = null;
    const other = outsideDb().accounts.find(
      (account) => account.user.id === OTHER_ORGANIZER_ID,
    );
    expect(other?.user.language).toBe("cs");
    const user = userEvent.setup();
    renderAt(paths.login);

    await user.type(
      await screen.findByLabelText("Email"),
      other?.user.email ?? "",
    );
    await user.type(screen.getByLabelText("Password"), other?.password ?? "");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("combobox", { name: "Jazyk" }),
    ).toBeInTheDocument();
    expect(i18n.resolvedLanguage).toBe("cs");
    expect(patchedMe).toHaveLength(0);
  });

  it("a viewer on a share link switches the language without any request", async () => {
    const user = userEvent.setup();
    renderAt(
      generatePath(paths.publicLeague, { shareToken: TEST_SHARE_TOKEN }),
    );

    await user.click(await screen.findByRole("combobox", { name: "Language" }));
    await user.click(await screen.findByRole("option", { name: "Čeština" }));

    expect(
      await screen.findByRole("combobox", { name: "Jazyk" }),
    ).toBeInTheDocument();
    expect(i18n.resolvedLanguage).toBe("cs");
    expect(patchedMe).toHaveLength(0);
  });
});
