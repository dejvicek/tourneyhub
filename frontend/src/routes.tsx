// The one route table (docs/style/frontend-style.md §9). Screens load lazily; the
// build groups each feature folder into one chunk (vite.config.ts), so an
// area costs one request, not one per screen. A screen's number is its frame
// in the Figma file's "Tournament lifecycle" page. Overlays (6c, 6d, 7, 7b)
// are child routes of the screen they open over, which renders <Outlet />.
//
// `lazy` is a function, not an object: React Router clears a lazy object's
// properties in place once loaded, which would break a second router built
// from this table, as the tests build one per test.
import type { RouteObject } from "react-router";
import { Navigate } from "react-router";

import { AppShell } from "@/components/AppShell";
import { NotFoundPage } from "@/components/NotFoundPage";
import { PageFallback } from "@/components/PageFallback";
import { RouteError } from "@/components/RouteError";
import { AccountLanguageSwitch } from "@/features/auth/AccountLanguageSwitch";
import { AccountMenu } from "@/features/auth/AccountMenu";
import {
  redirectIfSignedIn,
  requireSession,
} from "@/features/auth/requireSession";
import { RootWithSession } from "@/features/auth/SessionEndedRedirect";
import { paths } from "@/lib/paths";
import type { RouteHandle } from "@/lib/routeHandle";
import { HomePage } from "@/pages/HomePage";

// The result overlay (7, or 7b for a best-of match) over the screen that
// opened it: the schedule, the fields, the knockout or the rounds.
const enterResult = async () => ({
  Component: (await import("@/features/results/EnterResultPage"))
    .EnterResultPage,
});

export const routes: RouteObject[] = [
  {
    // Goes to the login when the session ends on any screen (ADR-006).
    Component: RootWithSession,
    HydrateFallback: PageFallback,
    ErrorBoundary: RouteError,
    children: [
      {
        element: (
          <AppShell
            account={<AccountMenu />}
            languageSwitch={<AccountLanguageSwitch />}
          />
        ),
        children: [
          { index: true, Component: HomePage },
          {
            ErrorBoundary: RouteError,
            children: [
              {
                path: paths.login,
                middleware: [redirectIfSignedIn],
                lazy: async () => ({
                  Component: (await import("@/features/auth/LoginPage"))
                    .LoginPage,
                }),
              },
              {
                path: paths.signUp,
                lazy: async () => ({
                  Component: (await import("@/features/auth/SignUpPage"))
                    .SignUpPage,
                }),
              },
              {
                path: paths.privacy, // FR-101: no account needed
                lazy: async () => ({
                  Component: (await import("@/pages/PrivacyPage")).PrivacyPage,
                }),
              },
              {
                path: paths.changePassword,
                middleware: [requireSession],
                lazy: async () => ({
                  Component: (
                    await import("@/features/auth/ChangePasswordPage")
                  ).ChangePasswordPage,
                }),
              },
              {
                path: paths.admin,
                middleware: [requireSession],
                lazy: async () => ({
                  Component: (await import("@/features/admin/AdminPage"))
                    .AdminPage,
                }),
              },
              {
                path: paths.myLeagues,
                middleware: [requireSession],
                lazy: async () => ({
                  Component: (await import("@/features/leagues/MyLeaguesPage"))
                    .MyLeaguesPage,
                }),
              },
            ],
          },
          {
            ErrorBoundary: RouteError,
            children: [
              {
                path: paths.publicLeague,
                lazy: async () => ({
                  Component: (
                    await import("@/features/public/PublicLeaguePage")
                  ).PublicLeaguePage,
                }),
              },
              {
                path: paths.publicTournament,
                lazy: async () => ({
                  Component: (
                    await import("@/features/public/PublicTournamentPage")
                  ).PublicTournamentPage,
                }),
              },
            ],
          },
          { path: "*", Component: NotFoundPage },
        ],
      },
      {
        path: paths.league,
        middleware: [requireSession],
        lazy: async () => {
          const { LeagueShell } =
            await import("@/features/leagues/LeagueShell");
          return {
            element: (
              <LeagueShell
                account={<AccountMenu />}
                languageSwitch={<AccountLanguageSwitch />}
              />
            ),
          };
        },
        ErrorBoundary: RouteError,
        children: [
          { index: true, element: <Navigate to="tournaments" replace /> },
          {
            path: paths.tournaments, // 1
            lazy: async () => ({
              Component: (
                await import("@/features/tournaments/TournamentsPage")
              ).TournamentsPage,
            }),
          },
          {
            // The tournament's frame: on a phone it replaces the league's
            // header and bottom bar (src/lib/routeHandle.ts).
            lazy: async () => ({
              Component: (
                await import("@/features/tournaments/TournamentLayout")
              ).TournamentLayout,
            }),
            handle: { hidesLeagueChrome: true } satisfies RouteHandle,
            children: [
              {
                path: paths.newTournament, // 2
                lazy: async () => ({
                  Component: (
                    await import("@/features/tournaments/SetupFormatPage")
                  ).SetupFormatPage,
                }),
              },
              {
                path: paths.tournament,
                lazy: async () => ({
                  Component: (
                    await import("@/features/tournaments/TournamentGuard")
                  ).TournamentGuard,
                }),
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/TournamentRedirect")
                      ).TournamentRedirect,
                    }),
                  },
                  {
                    path: paths.setupPlayers, // 3
                    handle: { screen: "setupPlayers" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/SetupPlayersPage")
                      ).SetupPlayersPage,
                    }),
                  },
                  {
                    path: paths.setupDraw, // 4
                    handle: { screen: "setupDraw" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/SetupDrawPage")
                      ).SetupDrawPage,
                    }),
                  },
                  {
                    path: paths.setupReview, // 5
                    handle: { screen: "setupReview" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/SetupReviewPage")
                      ).SetupReviewPage,
                    }),
                  },
                  {
                    path: paths.schedule, // 6
                    handle: { screen: "schedule" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/RoundRobinPage")
                      ).RoundRobinPage,
                    }),
                    children: [
                      { path: paths.scheduleResult, lazy: enterResult }, // 7, 7b
                    ],
                  },
                  {
                    path: paths.fields, // 6b
                    handle: { screen: "fields" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (await import("@/features/fields/FieldsPage"))
                        .FieldsPage,
                    }),
                    children: [
                      {
                        path: paths.moveMatch, // 6c
                        lazy: async () => ({
                          Component: (
                            await import("@/features/fields/MoveMatchPage")
                          ).MoveMatchPage,
                        }),
                      },
                      {
                        path: paths.editFields, // 6d
                        lazy: async () => ({
                          Component: (
                            await import("@/features/fields/EditFieldsPage")
                          ).EditFieldsPage,
                        }),
                      },
                      { path: paths.fieldsResult, lazy: enterResult }, // 7, 7b
                    ],
                  },
                  {
                    path: paths.tournamentStandings,
                    handle: {
                      screen: "tournamentStandings",
                    } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/TournamentStandingsPage")
                      ).TournamentStandingsPage,
                    }),
                  },
                  {
                    path: paths.groupPhaseDone, // 8
                    handle: { screen: "groupPhaseDone" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/GroupPhaseDonePage")
                      ).GroupPhaseDonePage,
                    }),
                  },
                  {
                    path: paths.knockout, // 9
                    handle: { screen: "knockout" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/KnockoutPage")
                      ).KnockoutPage,
                    }),
                    children: [
                      { path: paths.knockoutResult, lazy: enterResult }, // 7, 7b
                    ],
                  },
                  {
                    path: paths.startKnockout, // 13
                    handle: { screen: "startKnockout" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/StartKnockoutPage")
                      ).StartKnockoutPage,
                    }),
                  },
                  {
                    path: paths.finished, // 10
                    handle: { screen: "finished" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/FinishedPage")
                      ).FinishedPage,
                    }),
                  },
                  {
                    path: paths.betweenRounds, // 11
                    handle: { screen: "betweenRounds" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/BetweenRoundsPage")
                      ).BetweenRoundsPage,
                    }),
                    children: [
                      { path: paths.roundsResult, lazy: enterResult }, // 7, 7b
                    ],
                  },
                  {
                    path: paths.lateAndDisabled, // 12
                    handle: { screen: "lateAndDisabled" } satisfies RouteHandle,
                    lazy: async () => ({
                      Component: (
                        await import("@/features/tournaments/LateAndDisabledPage")
                      ).LateAndDisabledPage,
                    }),
                  },
                ],
              },
            ],
          },
          {
            path: paths.seasonStandings,
            lazy: async () => ({
              Component: (
                await import("@/features/standings/SeasonStandingsPage")
              ).SeasonStandingsPage,
            }),
          },
          {
            path: paths.players,
            lazy: async () => ({
              Component: (await import("@/features/players/PlayersPage"))
                .PlayersPage,
            }),
          },
          {
            path: paths.leagueSettings,
            lazy: async () => ({
              Component: (await import("@/features/leagues/LeagueSettingsPage"))
                .LeagueSettingsPage,
            }),
          },
        ],
      },
    ],
  },
];
