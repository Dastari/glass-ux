import { expect, test, type Locator } from "@playwright/test"

test.use({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" })

async function expectFlush(surface: Locator) {
  await expect(surface).toHaveCSS("border-top-width", "0px")
  await expect(surface).toHaveCSS("border-top-left-radius", "0px")
  await expect(surface).toHaveCSS("box-shadow", "none")
  expect(await surface.evaluate(node => getComputedStyle(node, "::before").display)).toBe("none")
}

for (const [route, trigger, selector] of [
  ["file-dialog", "Open files", ".fa-file-dialog"],
  ["dialog", "Agent settings", '.fa-dialog[data-kind="settings"]'],
  ["entity-settings-dialog", "Open relay settings", '.fa-dialog[data-kind="settings"]'],
  ["lightbox", "Open Sample landscape: harbour", ".fa-lightbox"],
]) {
  test(`${route} distinguishes a handset from a narrow desktop @responsive`, async ({ page }, info) => {
    await page.goto("./components/" + route)
    await page.addStyleTag({ content: ":root { --safe-top: 24px; --safe-bottom: 16px }" })
    await page.getByRole("button", { name: trigger, exact: true }).first().click()
    const popup = page.locator(selector + "[data-sheet]").first()
    await expect(popup).toBeVisible()
    const handle = popup.locator(".fa-dialog-handle")
    if (info.project.name === "phone") {
      await expectFlush(popup)
      await expect(handle).toBeHidden()
      await expect(popup).toHaveCSS("padding-top", "24px")
      await expect(popup).toHaveCSS("padding-bottom", "16px")
      await expect.poll(() => popup.boundingBox()).toEqual({ x: 0, y: 0, width: 393, height: 852 })
      const footer = popup.locator(".fa-dialog-footer").last()
      await expect(footer).toBeInViewport()
      const box = (await footer.boundingBox())!
      expect(box.y + box.height).toBeLessThanOrEqual(836)
    } else {
      await expect(handle).toBeVisible()
      await expect(popup).not.toHaveCSS("border-top-left-radius", "0px")
    }
    await page.keyboard.press("Escape")
    await expect(popup).toBeHidden()
  })
}

for (const [route, selector, frame] of [
  ["login-flow", '[data-testid="login-default"] .fa-login', ".fa-login-surface"],
  ["record-pane", ".fa-record-pane", ""],
  ["pane-layout", '[data-testid="pane-mail"] .fa-pane-layout', ".fa-pane-phone-main"],
  ["messenger-layout", ".fa-messenger", ".."],
]) {
  test(`${route} keeps embedded content framed @responsive`, async ({ page }, info) => {
    await page.goto("./components/" + route)
    const layout = page.locator(selector).first()
    await expect(layout).toBeVisible()
    const surface = frame ? layout.locator(frame) : layout
    await expect(surface).not.toHaveCSS("border-top-left-radius", "0px")
    // Give just this example the width of a dedicated route.
    await layout.evaluate(node => {
      const host = node.parentElement!
      host.style.cssText = "position:fixed;inset:0;width:100vw;max-width:none;padding:0;height:100dvh"
      if (!node.matches(".fa-login, .fa-messenger")) {
        Object.assign((node as HTMLElement).style, { width: "100vw", height: "100dvh" })
      }
    })
    if (info.project.name === "phone") {
      await expectFlush(surface)
      if (route === "login-flow") await expect(surface).toHaveCSS("min-height", "852px")
      if (route === "pane-layout") await expect(layout.locator(".fa-pane-phone-tabs")).toBeVisible()
      if (route !== "login-flow") {
        // A full-width card embedded in a feed still needs its own boundary.
        const box = route === "messenger-layout" ? surface : layout
        await box.evaluate(node => { node.style.height = "50dvh" })
        await expect(surface).not.toHaveCSS("border-top-left-radius", "0px")
      }
    } else {
      await expect(layout).not.toHaveAttribute("data-screen")
      await expect(surface).not.toHaveCSS("border-top-left-radius", "0px")
    }
  })
}

test("Workspace keeps phone navigation and removes the frame @responsive", async ({ page }, info) => {
  await page.goto("./components/workspace")
  const workspace = page.getByTestId("mini-workspace")
  await workspace.getByRole("button", { name: "Task manager" }).click()
  const sheet = workspace.locator('.fa-wm-window[data-geometry="sheet"]').first()
  await expect(sheet).toBeVisible()
  if (info.project.name === "phone") {
    await expectFlush(sheet)
    await expect(sheet.locator('[data-control="minimise"]')).toBeHidden()
    await expect(sheet.locator('[data-control="close"]')).toHaveCSS("min-width", "44px")
  } else await expect(sheet).not.toHaveAttribute("data-screen")
  await expect(sheet.locator('[data-control="close"]')).toBeVisible()
  await expect(sheet.locator('[data-control="maximise"]')).toBeHidden()
})
