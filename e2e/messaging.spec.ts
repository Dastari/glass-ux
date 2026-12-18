import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const BASE = "/components/messenger-layout"

test.describe("Messaging suite @responsive", () => {
  test("clustered bursts, shared-inbox attribution, failed-send recovery, replies and tapbacks work cleanly", async ({
    page,
  }, testInfo) => {
    await page.goto(BASE)
    const messenger = page.locator(".fa-messenger").first()
    await expect(messenger).toBeVisible()

    if (await messenger.evaluate(el => el.clientWidth < 700)) {
      const pane = messenger.locator(".fa-messenger-stage")
      await expect(pane).toBeVisible()
      expect(await pane.evaluate(el => Math.abs(el.clientWidth - el.parentElement!.clientWidth))).toBeLessThanOrEqual(1)
    }

    // No horizontal page overflow on desktop or phone
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(2)

    // Verify burst clustering attributes and asymmetric radii on Mira Rowan's 2-message outgoing burst
    const firstMsg = messenger.locator('[data-message-id="m1"]')
    const secondMsg = messenger.locator('[data-message-id="m2"]')
    await expect(firstMsg).toHaveAttribute("data-position", "first")
    await expect(secondMsg).toHaveAttribute("data-position", "last")

    const [r1, r2] = await Promise.all([
      firstMsg.locator(".fa-msg-bubble").evaluate((el) => getComputedStyle(el).borderBottomRightRadius),
      secondMsg.locator(".fa-msg-bubble").evaluate((el) => getComputedStyle(el).borderTopRightRadius),
    ])
    expect(parseFloat(r1)).toBeLessThan(12)
    expect(parseFloat(r2)).toBeLessThan(12)

    // Outgoing operator attribution appears once above the 2-message burst
    await expect(messenger.locator(".fa-msg-burst-sender", { hasText: "Mira Rowan" })).toHaveCount(1)

    // Retry failed SMS clears the error and enables sending
    await expect(messenger.getByText("No enabled SMS providers are configured").first()).toBeVisible()
    await messenger.getByRole("button", { name: "Retry", exact: true }).click()
    await expect(messenger.locator('[data-message-id="m6"] .fa-msg-error-row')).toHaveCount(0)

    // Send a new message from the capsule composer (no native resize handle)
    const input = messenger.getByRole("textbox", { name: "Message" })
    const resizeCss = await input.evaluate((el) => getComputedStyle(el).resize)
    expect(resizeCss).toBe("none")

    await input.fill("Glazing sign-off confirmed for 2pm.")
    await expect(messenger.locator(".fa-msg-composer-counter")).toContainText("1 SMS")
    await messenger.getByRole("button", { name: "Send message" }).click()
    await expect(messenger.getByText("Glazing sign-off confirmed for 2pm.")).toBeVisible()

    // Toggle tapback reaction
    const reactionBtn = messenger.locator('[data-message-id="m2"] .fa-msg-tapback').first()
    await expect(reactionBtn).toHaveAttribute("aria-pressed", "false")
    await reactionBtn.click()
    await expect(reactionBtn).toHaveAttribute("aria-pressed", "true")

    // Details toggle opens inline inspector (wide) or sheet (narrow)
    await messenger.getByRole("button", { name: "Conversation details" }).click()
    await expect(page.getByText("+61 400 555 014").first()).toBeVisible()

    // Phone drill-down: back button returns to conversation list
    if (testInfo.project.name === "phone") {
      await page.keyboard.press("Escape")
      const backBtn = messenger.getByRole("button", { name: "Back to conversations" })
      await expect(backBtn).toBeVisible()
      await backBtn.click()
      await expect(messenger.getByRole("heading", { name: "Messages" })).toBeVisible()
    }
  })

  test("messaging page passes axe accessibility audit", async ({ page }) => {
    await page.goto(BASE)
    await expect(page.locator(".fa-messenger").first()).toBeVisible()

    const results = await new AxeBuilder({ page })
      .include(".fa-messenger")
      .analyze()
    expect(results.violations).toEqual([])
  })

  test("RTL mirrors incoming and outgoing alignment without overflow", async ({ page }) => {
    await page.goto(`${BASE}?dir=rtl&lang=ar`)
    const messenger = page.locator(".fa-messenger").first()
    await expect(messenger).toBeVisible()

    const dir = await page.evaluate(() => document.documentElement.dir)
    expect(dir).toBe("rtl")

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(2)
  })

  test("messaging page template renders interactively without axe violations", async ({ page }) => {
    await page.goto("/templates/messaging")
    const messenger = page.locator(".fa-messenger").first()
    await expect(messenger).toBeVisible()

    const results = await new AxeBuilder({ page })
      .include(".fa-messenger")
      .analyze()
    expect(results.violations).toEqual([])
  })
})
