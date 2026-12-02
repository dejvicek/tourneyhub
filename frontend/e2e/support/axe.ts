import { access, appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  type Locator,
  test as base,
  type TestInfo,
} from "@playwright/test";
import type { AxeResults, NodeResult, Result } from "axe-core";

// The accessibility report (ADR-013, frontend-style §6): axe on the main
// screens in the light and the dark colour scheme. It is a report, not a
// gate, until RM-11: a violation does not fail the test. Each project writes
// e2e/test-results/axe-report/<project>.md, which CI adds to the job's
// summary.

/** WCAG 2.0, 2.1 and 2.2 at Levels A and AA, and axe's best practices. */
const TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

export type Scheme = "light" | "dark";

/**
 * Scans the screen the page shows in both schemes and adds it to the report.
 * `ready` is visible once the screen has loaded.
 */
export type ScanScreen = (
  screen: string,
  ready: Locator,
) => Promise<Record<Scheme, AxeResults>>;

export const test = base.extend<{ scanScreen: ScanScreen }>({
  // "provide", not "use": the React hooks rule reads use() as a hook.
  scanScreen: async ({ page }, provide, testInfo) => {
    const scan = async (screen: string, ready: Locator, scheme: Scheme) => {
      // Loaded again in the scheme, as a phone set to it opens the app: a
      // second scan of the same page measured the text in the colours of
      // the first scheme.
      await page.emulateMedia({ colorScheme: scheme });
      await page.reload();
      await expect(ready).toBeVisible();
      const results = await new AxeBuilder({ page })
        .options({
          runOnly: { type: "tag", values: TAGS },
          // Off by default in axe, as a WCAG 2.2 rule: 24 × 24 px (SC 2.5.8).
          rules: { "target-size": { enabled: true } },
        })
        .analyze();
      await testInfo.attach(`axe, ${screen}, ${scheme}`, {
        body: JSON.stringify(results.violations, null, 2),
        contentType: "application/json",
      });
      await report(testInfo, `${screen}, ${scheme}`, results.violations);
      return results;
    };
    await provide(async (screen, ready) => ({
      light: await scan(screen, ready, "light"),
      dark: await scan(screen, ready, "dark"),
    }));
  },
});

export { expect };

/** Adds one scan's violations to the project's Markdown report. */
async function report(
  testInfo: TestInfo,
  title: string,
  violations: Result[],
): Promise<void> {
  const file = path.join(
    testInfo.project.outputDir,
    "axe-report",
    `${testInfo.project.name}.md`,
  );
  await mkdir(path.dirname(file), { recursive: true });
  const header = await access(file).then(
    () => "",
    () => `### axe: ${testInfo.project.name}\n\n`,
  );
  const lines = [
    `- **${title}**: ${String(violations.length)} rule(s) violated`,
    ...violations.flatMap((violation) => [
      `  - ${violation.impact ?? "unknown"}, ${
        violation.tags.includes("best-practice") ? "best practice" : "WCAG"
      }, \`${violation.id}\`: ${violation.help} (${String(violation.nodes.length)} element(s))`,
      ...violation.nodes
        .slice(0, 3)
        .map((node) => `    - ${describeNode(node)}`),
    ]),
  ];
  await appendFile(file, `${header}${lines.join("\n")}\n`);
}

/** One element: its selector, the start of its HTML and, for contrast, the colours. */
function describeNode(node: NodeResult): string {
  const html = node.html.replaceAll(/\s+/g, " ").slice(0, 100);
  const contrast = node.any.find((check) => check.id === "color-contrast");
  const colours = contrast === undefined ? "" : `: ${contrast.message}`;
  return `\`${node.target.map(String).join(" ")}\` \`${html}\`${colours}`;
}
