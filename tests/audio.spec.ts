import { expect, test, type Page } from "@playwright/test";

// Run against a local guest-only build. Never send browser traffic to a live service.
const origin = "http://127.0.0.1:3138";
test.use({
  launchOptions: { channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  viewport: { width: 360, height: 780 },
});

async function openReview(page: Page, speech = true) {
  await page.route("**/*", route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  await page.addInitScript(enabled => {
    const due = { box: 1, due: 1, skills: { listening: { box: 1, due: 1 } } };
    if (!localStorage.getItem("thai-buddy-guest-v2")) {
      localStorage.setItem("thai-buddy-guest-v2", JSON.stringify({
        id: "guest-test", version: 1, state: { name: "Test", placed: true, xp: 50,
          srs: { hello: due, thanks: due } },
      }));
    }
    Object.defineProperty(window, "speechSynthesis", { value: {
      // An empty initial list lets the browser select by language. A plain
      // object cannot be assigned to a native utterance's voice property.
      getVoices: () => enabled ? [] : [{ lang: "en-US" }],
      cancel: () => {},
      speak: (u: SpeechSynthesisUtterance) => {
        sessionStorage.setItem("spoken", u.text);
        u.dispatchEvent(new Event("start"));
      },
    } });
  }, speech);
  await page.goto(origin + "/review");
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function answer(page: Page, label: string) {
  await page.locator("main .grid button").filter({ hasText: new RegExp(label + "$") }).first().click();
  await button(page, "Check").click();
  await button(page, "Continue").click();
}

test("one skip replaces only the current task, awards once and preserves due listening", async ({page}) => {
  await openReview(page);
  await button(page, "I can't listen right now").click();
  await button(page, "Skip this exercise").click();
  await expect(page.locator('main [lang="th"]')).toHaveText("สวัสดีค่ะ");
  await expect(page.locator("main")).not.toContainText("sà-wàt");
  await answer(page, "hello");
  await expect(button(page, "Play audio")).toBeVisible();
  await answer(page, "ขอบคุณค่ะ");
  await expect(page.getByText("+14")).toBeVisible();
  await expect(page.locator("dd")).toHaveText(["1/1","1/1","Not assessed","0"]);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(state.xp).toBe(64);
  expect(state.srs.hello.skills.listening.due).toBe(1);
  expect(state.srs.hello.skills.reading.box).toBe(1);
  expect(state.srs.thanks.skills.listening.box).toBe(2);
});

test("mute survives refresh and blocks autoplay and tone training until resume", async ({page}) => {
  await openReview(page);
  await button(page, "I can't listen right now").click();
  await button(page, "Mute for 15 minutes").click();
  await answer(page, "hello");
  await answer(page, "thank you");
  await expect(page.locator("dd")).toHaveText(["2/2","Not assessed","Not assessed","0"]);
  await page.evaluate(() => sessionStorage.removeItem("spoken"));
  await page.goto(origin + "/lesson/greetings-1");
  await page.reload();
  await expect(button(page, "Resume audio")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("spoken"))).toBeNull();
  await page.goto(origin + "/letters");
  await button(page, "Train").click();
  await expect(page.getByText("Tone practice needs audio.")).toBeVisible();
  await button(page, "Resume audio").click();
  await expect(page.getByText("Which tone is this?")).toBeVisible();
});

test("automatic expiry restores the next prompt without switching a question in progress", async ({page}) => {
  await page.clock.install();
  await openReview(page);
  await button(page, "I can't listen right now").click();
  await button(page, "Mute for 15 minutes").click();
  await expect(button(page, "Resume audio")).toBeVisible();
  await page.clock.fastForward(15 * 60_000 + 100);
  await expect(button(page, "Resume audio")).toHaveCount(0);
  await answer(page, "hello");
  await expect(button(page, "Play audio")).toBeVisible();
});

test("missing Thai voice offers a reading task without a failed attempt", async ({page}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await openReview(page, false);
  await expect(page.getByText(/Thai audio is unavailable/)).toBeVisible();
  await button(page, "Skip this exercise").click();
  await answer(page, "hello");
  await button(page, "Skip this exercise").click();
  await answer(page, "thank you");
  await expect(page.getByText("100%")).toBeVisible();
  await expect(page.getByText("+14")).toBeVisible();
});

test("a whole muted lesson counts the original error, not its prompted retry", async ({page}) => {
  await openReview(page);
  await button(page, "I can't listen right now").click();
  await button(page, "Mute for 15 minutes").click();
  await page.goto(origin + "/lesson/numbers-1");
  for (let i = 0; i < 4; i++) await button(page, "Next").click();
  await button(page, "Start practice").click();

  const pairs = [
    ["หนึ่ง", "one"], ["สอง", "two"], ["สาม", "three"], ["สี่", "four"], ["ห้า", "five"],
  ];
  for (let i = 0; i < 11; i++) {
    const heading = await page.locator("main h2").innerText();
    expect(heading).not.toBe("What did you hear?");
    const prompt = await page.locator("main h2").locator("..").innerText();
    const recall = heading === "Choose the Thai word";
    const target = pairs.find(pair => prompt.toLowerCase().includes(pair[recall ? 1 : 0]));
    expect(target).toBeDefined();
    if (i === 0) {
      await page.locator("main .grid button").filter({ hasNotText: target![1] }).first().click();
      await button(page, "Check").click();
      await button(page, "Continue").click();
    } else {
      await answer(page, target![recall ? 0 : 1]);
    }
    const overflow = await page.evaluate(() => Array.from(document.querySelectorAll("main *"))
      .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
      .map(el => [el.className, el.textContent?.slice(0,45)]));
    expect(overflow).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(page.getByText("90%")).toBeVisible();
  await expect(page.getByText("+18")).toBeVisible();
  await expect(page.locator("dd")).toHaveText(["7/8","Not assessed","2/2","1"]);
});
