import {
  mutationOptions,
  type QueryClient,
  queryOptions,
} from "@tanstack/react-query";

import { api, dataOf } from "@/api/client";
import { forgetSession, isLoggedOut, setAccessToken } from "@/api/token";
import type { Language } from "@/i18n/language";

/** The refresh and logout routes require it against CSRF (ADR-006). */
const CSRF = { "X-Requested-With": "tourneyhub" };

/** Lets the language notice find the save, wherever it was started. */
export const SAVE_LANGUAGE_KEY = ["me", "language"] as const;

export const authQueries = {
  me: () =>
    queryOptions({
      queryKey: ["me"],
      queryFn: ({ signal }) => dataOf(api.GET("/api/v1/me", { signal })),
      // After a logout there is nobody to ask about (it would only be a 401).
      enabled: !isLoggedOut(),
    }),
};

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUp extends Credentials {
  signupCode: string;
  displayName: string;
  language: Language;
}

export const authMutations = {
  logIn: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: async (credentials: Credentials) => {
        const { access_token } = await dataOf(
          api.POST("/api/v1/auth/login", { body: credentials }),
        );
        setAccessToken(access_token);
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
    }),
  signUp: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: async (input: SignUp) => {
        const { access_token } = await dataOf(
          api.POST("/api/v1/auth/signup", {
            body: {
              signup_code: input.signupCode,
              email: input.email,
              display_name: input.displayName,
              password: input.password,
              language: input.language,
            },
          }),
        );
        setAccessToken(access_token);
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
    }),
  changePassword: () =>
    mutationOptions({
      mutationFn: (input: { currentPassword: string; newPassword: string }) =>
        dataOf(
          api.POST("/api/v1/auth/password", {
            body: {
              current_password: input.currentPassword,
              new_password: input.newPassword,
            },
          }),
        ),
    }),
  /** FR-081: the organizer's language is saved to their account. */
  saveLanguage: (queryClient: QueryClient) =>
    mutationOptions({
      mutationKey: SAVE_LANGUAGE_KEY,
      // Rapid switches go one after another, the last one saved last.
      scope: { id: "me" },
      mutationFn: (language: Language) =>
        dataOf(api.PATCH("/api/v1/me", { body: { language } })),
      onSettled: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
    }),
  logOut: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: () =>
        dataOf(
          api.POST("/api/v1/auth/logout", {
            params: { header: CSRF },
          }),
        ),
      // Logged out on this device whatever the answer: nothing of the
      // organizer's data stays in the cache.
      onSettled: () => {
        forgetSession();
        queryClient.clear();
      },
    }),
};

/**
 * Restores the session from the refresh cookie when no access token is in
 * memory, as after a reload (ADR-006). True if it worked.
 */
export async function restoreSession(): Promise<boolean> {
  if (isLoggedOut()) {
    return false;
  }
  try {
    const { access_token } = await dataOf(
      api.POST("/api/v1/auth/refresh", { params: { header: CSRF } }),
    );
    setAccessToken(access_token);
    return true;
  } catch {
    return false;
  }
}
