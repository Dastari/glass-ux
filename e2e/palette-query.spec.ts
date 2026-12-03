import { expect, test } from "@playwright/test";

/* #44: a host reads the palette's query and registers records the server matched. */

test("records a server found by phone number show in the palette, then clear when it closes", async ({ page }) => {
  await page.goto("./components/palette-provider");
  const demo = page.getByTestId("palette-server");
  await demo.scrollIntoViewIfNeeded();
  await demo.getByRole("button", { name: "Open command palette" }).click();
  const palette = page.getByRole("dialog", { name: "Command palette" });
  const field = palette.getByRole("combobox", { name: "Search commands" });
  await expect(field).toBeFocused();
  await field.fill("0398");
  // Neither name nor role holds 0398: only the server's match shows them.
  const people = palette.getByRole("group", { name: "People" });
  await expect(people.getByRole("option")).toHaveText([/Noor Quinn/, /Tobin Hale/]);
  await field.fill("555 7");
  await expect(people.getByRole("option")).toHaveText([/Ellis Park/]);
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);
  // Reopened: an empty query, and the host's search has cleared.
  await demo.getByRole("button", { name: "Open command palette" }).click();
  await expect(field).toHaveValue("");
  await expect(palette.getByRole("group", { name: "People" })).toHaveCount(0);
});
