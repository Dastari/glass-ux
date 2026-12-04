import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("DataTable rotated headers (#60)", () => {
  test("allocates height, keeps labels unclipped, aligns horizontal siblings, sorts, and passes axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1520, height: 1000 });
    await page.goto("/components/data-table");

    const wrap = page.getByTestId("dt-rotated-matrix");
    await wrap.scrollIntoViewIfNeeded();
    const dt = wrap.locator(".fa-dt");
    await expect(dt).toHaveAttribute("data-rotated-headers", "");

    const head = dt.locator(".fa-dt-head");
    const headRow = dt.locator(".fa-dt-head-row");
    const headBox = (await head.boundingBox())!;
    const headRowBox = (await headRow.boundingBox())!;
    // Rotated header row grows taller than the standard ~40px header row.
    expect(headRowBox.height).toBeGreaterThan(75);
    expect(headRowBox.height).toBeLessThanOrEqual(170);

    // Every rotated label stays inside the header row vertically (never overlapping the group band above or body below)
    // and inside the header scroll viewport horizontally (trailing overhang reserved).
    const checks = await head.evaluate((headEl) => {
      const rowEl = headEl.querySelector(".fa-dt-head-row")!;
      const rowRect = rowEl.getBoundingClientRect();
      const rots = [...headEl.querySelectorAll<HTMLElement>(".fa-dt-th-rot")];
      return rots.map((rot) => {
        const r = rot.getBoundingClientRect();
        return {
          text: rot.textContent?.trim(),
          topDelta: r.top - rowRect.top,
          bottomDelta: rowRect.bottom - r.bottom,
          rightDelta: rowRect.right - r.right,
        };
      });
    });

    expect(checks.length).toBeGreaterThan(5);
    for (const item of checks) {
      expect(item.topDelta, `${item.text} clipped at top`).toBeGreaterThanOrEqual(-1);
      expect(item.bottomDelta, `${item.text} clipped at bottom`).toBeGreaterThanOrEqual(-1);
      expect(item.rightDelta, `${item.text} clipped at trailing edge`).toBeGreaterThanOrEqual(-1);
    }

    // Horizontal pinned headers stay anchored to the bottom baseline of the rotated header band.
    const nameBtn = dt.getByRole("button", { name: "Name", exact: true });
    const nameBox = (await nameBtn.boundingBox())!;
    expect(Math.abs(headBox.y + headBox.height - (nameBox.y + nameBox.height))).toBeLessThanOrEqual(2);

    // First body row sits strictly below the rotated header (no overlap).
    const firstRow = dt.locator(".fa-dt-rows > [role='row']").first();
    const firstRowBox = (await firstRow.boundingBox())!;
    expect(firstRowBox.y).toBeGreaterThanOrEqual(headBox.y + headBox.height - 1);

    // Clicking a sortable rotated column along its angled lane sorts it cleanly and keeps aria-sort accurate.
    const whiteCard = dt.locator('.fa-dt-th[data-col="skill_whiteCard"]');
    const whiteCardBtn = whiteCard.locator(".fa-dt-th-button");
    const whiteCardBox = (await whiteCardBtn.boundingBox())!;
    await whiteCardBtn.click({ position: { x: whiteCardBox.width / 2, y: whiteCardBox.height - 14 } });
    await expect(whiteCard).toHaveAttribute("aria-sort", /ascending|descending/);

    // Switching angles dynamically updates header geometry, and 0° restores standard height.
    await wrap.getByRole("button", { name: "-90°", exact: true }).click();
    await expect
      .poll(async () => (await headRow.boundingBox())!.height)
      .toBeGreaterThan(headRowBox.height - 5);

    await wrap.getByRole("button", { name: "+45°", exact: true }).click();
    await expect(dt.locator(".fa-dt-th[data-rotated='end']").first()).toBeVisible();

    await wrap.getByRole("button", { name: "0°", exact: true }).click();
    await expect(dt).not.toHaveAttribute("data-rotated-headers", "");
    await expect.poll(async () => (await headRow.boundingBox())!.height).toBeLessThan(60);

    // Restore -45° and run axe on the rotated matrix.
    await wrap.getByRole("button", { name: "-45°", exact: true }).click();
    await expect(dt).toHaveAttribute("data-rotated-headers", "");
    const results = await new AxeBuilder({ page })
      .include('[data-testid="dt-rotated-matrix"]')
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test("mirrors cleanly in RTL at compact density and 1.25 scale, and falls back to cards on phone @responsive", async ({
    page,
  }, testInfo) => {
    const isPhone = testInfo.project.name === "phone";
    if (!isPhone) await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/components/data-table");

    const wrap = page.getByTestId("dt-rotated-matrix");
    await wrap.scrollIntoViewIfNeeded();
    const dt = wrap.locator(".fa-dt");

    if (isPhone) {
      // Narrow phone viewports switch to cards with normal horizontal labels (no rotated header band).
      await expect(dt).toHaveAttribute("data-mode", "cards");
      await expect(dt).not.toHaveAttribute("data-rotated-headers", "");
      return;
    }

    await expect(dt).toHaveAttribute("data-rotated-headers", "");

    // Apply RTL + compact density + 1.25 UI scale and confirm labels stay unclipped.
    await page.evaluate(() => {
      document.documentElement.setAttribute("dir", "rtl");
      document.documentElement.setAttribute("data-density", "compact");
      document.documentElement.style.setProperty("--ui-scale", "1.25");
    });

    await expect
      .poll(async () => {
        return dt.locator(".fa-dt-head").evaluate((headEl) => {
          const headRect = headEl.getBoundingClientRect();
          const rots = [...headEl.querySelectorAll<HTMLElement>(".fa-dt-th-rot")];
          return (
            rots.length > 0 &&
            rots.every((rot) => {
              const r = rot.getBoundingClientRect();
              return r.top >= headRect.top - 2 && r.bottom <= headRect.bottom + 2;
            })
          );
        });
      })
      .toBe(true);
  });
});
