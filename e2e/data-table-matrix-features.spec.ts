import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/*
 * Matrix DataTable features (#61 column groups & group visibility, #62 sticky summary/footer rows,
 * #63 header icons & clickable column headers) verified together with #60 rotated headers.
 */

test.use({ viewport: { width: 1520, height: 1000 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("glass-ux.appearance.v1", JSON.stringify({ motion: "reduced", mode: "light" })),
  );
  await page.goto("/components/data-table");
  const wrap = page.getByTestId("dt-rotated-matrix");
  await expect(wrap).toBeVisible({ timeout: 30_000 });
  await wrap.scrollIntoViewIfNeeded();
});

test("column groups span headers, divide adjacent groups, and toggle cleanly in Columns menu (#61)", async ({
  page,
}) => {
  const wrap = page.getByTestId("dt-rotated-matrix");
  const dt = wrap.locator(".fa-dt");

  await expect(dt).toHaveAttribute("data-column-groups", "");
  const safetyBand = dt.locator('.fa-dt-group-th[data-group="safety"]');
  const opsBand = dt.locator('.fa-dt-group-th[data-group="operations"]');
  await expect(safetyBand).toBeVisible();
  await expect(opsBand).toBeVisible();
  await expect(safetyBand).toHaveAttribute("aria-colspan", "7");
  await expect(opsBand).toHaveAttribute("data-group-start", "");

  // Group header cell spans the exact width of its underlying columns.
  const alignment = await dt.evaluate((root) => {
    const groupRect = root.querySelector('.fa-dt-group-th[data-group="safety"]')!.getBoundingClientRect();
    const firstCol = root.querySelector('.fa-dt-th[data-col="skill_whiteCard"]')!.getBoundingClientRect();
    const lastCol = root.querySelector('.fa-dt-th[data-col="skill_confinedSpace"]')!.getBoundingClientRect();
    return {
      leftDiff: Math.abs(groupRect.left - firstCol.left),
      rightDiff: Math.abs(groupRect.right - lastCol.right),
    };
  });
  expect(alignment.leftDiff).toBeLessThanOrEqual(2);
  expect(alignment.rightDiff).toBeLessThanOrEqual(2);

  // Columns menu groups columns under group toggle with indeterminate state.
  await dt.getByRole("button", { name: "Columns and density" }).click();
  const safetyToggle = page.getByRole("menuitemcheckbox", { name: /Safety & Licences/ });
  await expect(safetyToggle).toHaveAttribute("aria-checked", "true");

  // Uncheck one column inside Safety -> group toggle becomes mixed.
  await page.getByRole("menuitemcheckbox", { name: "First aid" }).click();
  await expect(safetyToggle).toHaveAttribute("aria-checked", "mixed");
  await expect(safetyBand).toHaveAttribute("aria-colspan", "6");

  // Click group toggle -> restores all columns in Safety; click again -> hides entire group.
  await safetyToggle.click();
  await expect(safetyToggle).toHaveAttribute("aria-checked", "true");
  await safetyToggle.click();
  await expect(safetyBand).toHaveCount(0);
  // Restore group so axe runs on the full matrix.
  await safetyToggle.click();
  await page.keyboard.press("Escape");
});

test("sticky summary rows stay visible while scrolling vertically and stay aligned horizontally (#62)", async ({
  page,
}) => {
  const wrap = page.getByTestId("dt-rotated-matrix");
  const dt = wrap.locator(".fa-dt");

  await expect(dt).toHaveAttribute("data-summary", "");
  const summary = dt.locator(".fa-dt-summary");
  await expect(summary).toBeVisible();
  await expect(summary.getByRole("rowheader", { name: "Ticked" })).toBeVisible();
  await expect(summary.getByRole("rowheader", { name: "With a current card" })).toBeVisible();

  const beforeScroll = (await summary.boundingBox())!;

  // Scroll the table body vertically and verify summary band remains pinned at the exact same y.
  const scroller = dt.locator(".fa-dt-scroll");
  await scroller.evaluate((el) => {
    el.scrollTop = 200;
  });
  const afterVertical = (await summary.boundingBox())!;
  expect(Math.abs(afterVertical.y - beforeScroll.y)).toBeLessThanOrEqual(1);

  // Verify pinned Name cell and data cell in summary align horizontally with column headers.
  const colAlign = await dt.evaluate((root) => {
    const headerWhiteCard = root.querySelector('.fa-dt-th[data-col="skill_whiteCard"]')!.getBoundingClientRect();
    const summaryWhiteCard = root.querySelector('.fa-dt-summary-cell[data-col="skill_whiteCard"]')!.getBoundingClientRect();
    const headerName = root.querySelector('.fa-dt-th[data-col="name"]')!.getBoundingClientRect();
    const summaryName = root.querySelector('.fa-dt-summary-cell[data-col="name"]')!.getBoundingClientRect();
    return {
      whiteCardDiff: Math.abs(headerWhiteCard.left - summaryWhiteCard.left),
      nameDiff: Math.abs(headerName.left - summaryName.left),
    };
  });
  expect(colAlign.whiteCardDiff).toBeLessThanOrEqual(1.5);
  expect(colAlign.nameDiff).toBeLessThanOrEqual(1.5);
});

test("header icons and clickable non-sortable headers work cleanly without nested interactive elements (#63)", async ({
  page,
}) => {
  const wrap = page.getByTestId("dt-rotated-matrix");
  const dt = wrap.locator(".fa-dt");

  // Card-backed skill column displays decorative icon and clickable button.
  const firstAidCol = dt.locator('.fa-dt-th[data-col="skill_firstAid"]');
  await expect(firstAidCol.locator(".fa-dt-th-icon")).toBeVisible();
  const actionBtn = firstAidCol.locator("button.fa-dt-th-button[data-header-action]");
  await expect(actionBtn).toBeVisible();

  // Verify no nested interactive elements inside any column header button.
  const nestedCount = await dt.evaluate((root) => {
    return root.querySelectorAll(".fa-dt-th-button button, .fa-dt-th-button a").length;
  });
  expect(nestedCount).toBe(0);

  // Clicking the non-sortable header along its angled lane triggers the host callback (shown in table status).
  const actionBox = (await actionBtn.boundingBox())!;
  await actionBtn.click({ position: { x: actionBox.width / 2, y: actionBox.height - 14 } });
  await expect(dt).toContainText("Selected skill: First aid");

  // Full axe accessibility audit across the combined matrix.
  const results = await new AxeBuilder({ page })
    .include('[data-testid="dt-rotated-matrix"]')
    .analyze();
  expect(results.violations).toEqual([]);
});
