import { expect, test, type Page } from "@playwright/test";
import { WORDS, WORD_BY_ID } from "../src/data/words";
import { displayThai } from "../src/lib/polite";
import { PRACTICE_TONES as TONES } from "../src/lib/letter-quiz";

// Run against a local guest-only build. Never send browser traffic to a live service.
const origin = "http://127.0.0.1:" + Number(process.env.PLAYWRIGHT_PORT || 3138);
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

test("retake distinguishes unknown, handles missing audio, keeps guest progress", async ({page}) => {
  await openReview(page, false);
  await page.evaluate(() => {
    const guest = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
    Object.assign(guest.state, {level:5, recommendedLevel:5, completedLessons:["food-1"],
      dailyGoal:30, gender:"female", lastActiveDate:null, streak:0, todayDate:null, todayXp:0});
    localStorage.setItem("thai-buddy-guest-v2", JSON.stringify(guest));
  });
  await page.goto(origin + "/profile");
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  const before = await snapshot();
  await page.getByRole("link", { name: "Retake placement test" }).click();
  for (let i = 0; i < 8; i++) {
    if (i === 2) {
      await expect(page.locator("main").getByRole("alert")).toContainText("unavailable");
      await button(page, "Read instead").click();
    }
    if (i === 5) await button(page, "Mute for 15 minutes").click();
    await button(page, "I don't know").click();
    await expect(page.locator("main [role=status] [lang=th]")).toBeVisible();
    await expect(page.locator("main .border-danger")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await button(page, "Continue").click();
  }
  await expect(page.locator("dd")).toHaveText(["0","0","8"]);
  await button(page, "Start recommended lessons").click();
  await expect(page).toHaveURL(/learn#/);
  await page.reload();
  await expect(page.getByText("Daily goal", {exact:false}).first()).toBeVisible();
  expect(await snapshot()).toEqual({...before, level:5, recommendedLevel:1});
});

test("new learner can reach the last topic in dark mode with 15 correct answers", async ({page}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await openReview(page);
  await page.evaluate(() => {
    localStorage.setItem("thai-buddy-theme", "dark");
    const guest = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
    guest.state.placed = false;
    localStorage.setItem("thai-buddy-guest-v2", JSON.stringify(guest));
  });
  await page.goto(origin + "/diagnostic");
  for (let i = 0; i < 15; i++) {
    const title = await page.locator("main h1").innerText();
    const situation = title.includes("cashier") ? "no_offer" : title.includes("café") ? "water" :
      title.includes("discount") ? "ph_discount" : null;
    const recall = title === "Choose the Thai word";
    const prompt = situation ? "" : title === "What did you hear?"
      ? await page.evaluate(() => sessionStorage.getItem("spoken"))
      : await page.locator("main h1 + *").innerText();
    const target = situation ? WORD_BY_ID[situation] : WORDS.find(w =>
      (recall ? w.en : displayThai(w, "female").thai) === prompt)!;
    await button(page, situation || recall ? displayThai(target,"female").thai : target.en).click();
    await button(page, "Continue").click();
  }
  await expect(page.locator("dd")).toHaveText(["15","0","0"]);
  await expect(page.getByText(/Course level 5/)).toBeVisible();
  await button(page, "Start recommended lessons").click();
  await expect(page.getByText("Level 5", {exact:true}).first()).toBeInViewport();
});

test("unknown in review reveals the solution, schedules the skill, and cannot loop forever", async ({page}) => {
  await openReview(page);
  for (let i=0; i<4; i++) {
    await button(page, "I don't know").click();
    await expect(page.locator("footer [lang=th]")).toBeVisible();
    await button(page, "Continue").click();
  }
  await expect(page.locator("dd")).toHaveText(["Not assessed","0/2","Not assessed","2","2"]);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(state.xp).toBe(50);
  expect(state.srs.hello.skills.listening.due).toBeGreaterThan(Date.now());
});

test("unknown clears a tentative lesson answer and shows feedback", async ({page}) => {
  await openReview(page);
  await page.goto(origin + "/lesson/numbers-1");
  for (let i = 0; i < 4; i++) await button(page, "Next").click();
  await button(page, "Start practice").click();
  await expect(page.locator("main")).not.toContainText(/[0-9]/);
  await expect(page.locator("main h2")).toHaveText("What does this mean?");
  await page.locator("main .grid button").first().click();
  await button(page, "I don't know").click();
  await expect(page.locator("footer [lang=th]")).toBeVisible();
  await expect(page.locator(".border-danger")).toHaveCount(0);
  await button(page, "Continue").click();
  await expect(page.getByText("Match the pairs")).toBeVisible();
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);
});

async function answer(page: Page, label: string) {
  await button(page, label).click();
  await button(page, "Check").click();
  await button(page, "Continue").click();
}

test("audio to meaning counts as listening without revealing Thai", async ({page}) => {
  await openReview(page);
  await expect(page.locator("main h2")).toHaveText("What does the audio mean?");
  await expect(page.locator("main")).not.toContainText(/[ก-๙]/);
  await answer(page, "hello");
  await answer(page, "ขอบคุณค่ะ");
  await expect(page.locator("dd")).toHaveText(["Not assessed","2/2","Not assessed","0"]);
});

test("ten blind prompts, replay, unknown and per-tone scoring", async ({page}) => {
  await openReview(page);
  await page.goto(origin + "/letters");
  await button(page, "Practice tones").click();
  for (let i = 0; i < 10; i++) {
    await button(page, "Play audio").click();
    const spoken = await page.evaluate(() => sessionStorage.getItem("spoken"));
    const tone = TONES.find(t => t.exampleThai === spoken)!;
    await expect(page.locator("body")).not.toContainText(/[ก-๙]/);
    await expect(page.locator("body")).not.toContainText(tone.exampleRoman);
    if (tone.name === "Mid") await button(page, "I don't know").click();
    else {
      await button(page, tone.name).click();
      await button(page, "Check").click();
    }
    await expect(page.locator("footer")).toContainText(tone.exampleRoman);
    await expect(page.locator("footer")).toContainText(tone.mark);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await button(page, "Continue").click();
  }
  await expect(page.locator("dd")).toHaveText(["0/2","2/2","2/2","2/2","2/2"]);
  await expect(page.getByText(/First try: 8\/10/)).toBeVisible();
});

test("missing voice blocks tones; letter fallback and retries give no free credit", async ({page}) => {
  await openReview(page, false);
  await page.goto(origin + "/letters");
  await button(page, "Practice tones").click();
  await expect(page.getByText("Thai audio is unavailable.")).toBeVisible();
  await expect(button(page, "Check")).toHaveCount(0);
  await button(page, "Back to letters").click();
  await button(page, "Practice").first().click();
  let replacements = 0;
  for (let i = 0; i < 16; i++) {
    const title = await page.locator("main h1").innerText();
    if (title.includes("starts")) {
      await button(page, "Read instead").click();
      replacements++;
    }
    await expect(page.locator("main .grid button")).toHaveCount(4);
    await button(page, "I don't know").click();
    await button(page, "Continue").click();
  }
  expect(replacements).toBe(4);
  await expect(page.getByText(/First try: 0\/8/)).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state.xp)).toBe(50);
});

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

test("a silent review pays once; reopening defers audio until resume", async ({page}) => {
  await openReview(page);
  await button(page, "I can't listen right now").click();
  await button(page, "Mute for 15 minutes").click();
  await answer(page, "hello");
  await answer(page, "thank you");
  await expect(page.getByText("+14")).toBeVisible();
  for (let i=0; i<2; i++) {
    await page.reload();
    await expect(page.getByText("Listening still due")).toBeVisible();
    await expect(button(page,"Check")).toHaveCount(0);
  }
  await button(page,"Resume audio").click();
  await expect(button(page,"Play audio")).toBeVisible();
  for (const label of ["hello","thank you"]) {
    await button(page,"I can't listen right now").click();
    await button(page,"Skip this exercise").click();
    await expect(page.getByText(/Extra reading/)).toBeVisible();
    await answer(page,label);
  }
  await expect(page.getByText("+0")).toBeVisible();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(state.xp).toBe(64);
  expect(state.srs.hello.skills.listening.due).toBe(1);
  await page.reload();
  await answer(page,"hello");
  await answer(page,"ขอบคุณค่ะ");
  await expect(page.getByText("+14")).toBeVisible();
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
  let recalls = 0;
  for (let i = 0; i < 14 && await page.locator("main h2").count(); i++) {
    const heading = await page.locator("main h2").innerText();
    expect(heading).not.toBe("What did you hear?");
    if (heading === "Build the sentence") {
      await expect(page.getByText("sǎawng khùat")).toBeVisible();
      for (const text of ["เอาน้ำ","สองขวด","ค่ะ"]) await page.getByText(text,{exact:true}).click();
      await button(page,"Check").click();
      await expect(page.getByText("เอาน้ำสองขวดค่ะ")).toBeVisible();
      await expect(button(page,"Play sentence")).toHaveCount(0);
      await button(page,"Continue").click();
      break;
    }
    if (heading === "Match the pairs") {
      for (const [thai, english] of pairs) {
        if (await button(page, thai).count()) {
          await button(page, thai).click();
          await button(page, english).click();
        }
      }
      await button(page, "Continue").click();
      continue;
    }
    if (heading === "Complete the sentence") {
      recalls++;
      await button(page, "สอง").click();
      await button(page, "Check").click();
      await expect(button(page, "Play sentence")).toHaveCount(0);
      await expect(page.getByText("เอากาแฟสองแก้วค่ะ")).toBeVisible();
      await button(page, "Continue").click();
      continue;
    }
    const prompt = await page.locator("main h2").locator("..").innerText();
    const recall = heading === "Choose the Thai word";
    if (recall) recalls++;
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
  expect([2,3]).toContain(recalls);
  await expect(page.getByText(recalls === 2 ? "90%" : "91%")).toBeVisible();
  await expect(page.getByText("+20")).toBeVisible();
  await expect(page.locator("dd")).toHaveText(["7/8","Not assessed",recalls + "/" + recalls,"1/1","1"]);
});

async function reviewSentences(page: Page, lessons: string[]) {
  await openReview(page);
  await page.evaluate(ids => {
    const guest = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
    const due = {box:2,due:1};
    guest.state.srs = Object.fromEntries(ids.map(id => ["build:" + id,{...due,skills:{recall:due}}]));
    guest.state.gender = "male";
    localStorage.setItem("thai-buddy-guest-v2",JSON.stringify(guest));
    localStorage.setItem("thai-buddy-theme","dark");
  }, lessons);
  await page.reload();
  await expect(page.getByText("Build the sentence")).toBeVisible();
}

test("sentence-only review supports removal, reset, alternative order, sound and hints", async ({page}) => {
  await reviewSentences(page,["time-1","fruits-2"]);
  const bank = page.getByRole("group",{name:"Word bank"});
  const chosen = page.getByRole("group",{name:"Your sentence"});
  await expect(button(page,"Check")).toBeDisabled();
  await bank.getByText("เรา").click();
  await chosen.getByText("เรา").click();
  await expect(chosen.getByRole("button")).toHaveCount(0);
  await bank.getByText("ไป").click();
  await button(page,"Clear").click();
  for (const text of ["พรุ่งนี้","เรา","ไป","ครับ"]) await bank.getByText(text,{exact:true}).click();
  await button(page,"Check").click();
  await expect(page.getByText("Correct!",{exact:true})).toBeVisible();
  await button(page,"Play sentence").click();
  expect(await page.evaluate(() => sessionStorage.getItem("spoken"))).toBe("พรุ่งนี้เราไปครับ");
  await button(page,"Continue").click();
  await button(page,"Show pronunciation").click();
  await expect(page.getByText("à-ngùn")).toBeVisible();
  for (const text of ["มี","องุ่น","ไหม","ครับ"]) await bank.getByText(text,{exact:true}).click();
  await button(page,"Check").click();
  await expect(page.getByText("Correct with a hint")).toBeVisible();
  await button(page,"Continue").click();
  await expect(page.locator("dd")).toHaveText(["Not assessed","Not assessed","Not assessed","1/2","1","0"]);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(state.srs["build:time-1"].skills.recall.box).toBe(3);
  expect(state.srs["build:fruits-2"].skills.recall.box).toBe(2);
  expect(state.xp).toBe(52);
});

test("advanced distractors, incorrect order and unknown leave vocabulary untouched", async ({page}) => {
  await reviewSentences(page,["concepts-1","concepts-2"]);
  const bank = page.getByRole("group",{name:"Word bank"});
  await expect(bank.getByRole("button")).toHaveCount(9);
  for (const text of ["ครับ","เรา","ทำ","งาน","ที่","โรงเรียน","วันนี้"])
    await bank.getByText(text,{exact:true}).click();
  await button(page,"Check").click();
  await expect(page.getByText("Check the word order")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await button(page,"Continue").click();
  await button(page,"I don't know").click();
  await expect(page.getByText("For review",{exact:true})).toBeVisible();
  await button(page,"Continue").click();
  await expect(page.getByText("+0")).toBeVisible();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(Object.keys(state.srs)).toHaveLength(2);
  expect(state.xp).toBe(50);
});

test("pair errors, unknown answers and sentence retries preserve first attempts in review", async ({page}) => {
  await openReview(page);
  await page.evaluate(() => {
    const guest = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
    const due = {box:2,due:1};
    guest.state.gender = "male";
    guest.state.srs = Object.fromEntries(["coffee","rice","water","milk"].map(id =>
      [id,{...due,skills:id === "coffee" ? {reading:due,recall:due} : {reading:due}}]));
    localStorage.setItem("thai-buddy-guest-v2", JSON.stringify(guest));
    localStorage.setItem("thai-buddy-theme","dark");
  });
  await page.reload();
  await button(page,"กาแฟ").click();
  await button(page,"rice").click();
  await expect(page.getByText("Try another pair")).toBeVisible();
  await button(page,"coffee").click();
  await button(page,"กาแฟ").click();
  await button(page,"ข้าว").click();
  await button(page,"I don't know").click();
  await expect(page.getByText(/khâao/)).toBeVisible();
  await button(page,"Continue").click();
  for (const label of ["water","น้ำ","นม","milk","Continue"]) await button(page,label).click();
  await expect(page.getByText("Complete the sentence")).toBeVisible();
  await button(page,"I don't know").click();
  await expect(page.getByText("เอากาแฟหนึ่งแก้วครับ")).toBeVisible();
  await button(page,"Play sentence").click();
  expect(await page.evaluate(() => sessionStorage.getItem("spoken"))).toBe("เอากาแฟหนึ่งแก้วครับ");
  await button(page,"Continue").click();
  await answer(page,"milk");
  await answer(page,"coffee");
  await answer(page,"rice");
  await answer(page,"กาแฟ");
  await expect(page.locator("dd")).toHaveText(["2/4","Not assessed","0/1","2","2"]);
  await expect(page.getByText("+4")).toBeVisible();
  const cards = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state.srs);
  expect(cards.coffee.skills.reading.box).toBe(1);
  expect(cards.coffee.skills.recall.box).toBe(1);
  expect(cards.rice.skills.reading.box).toBe(1);
  expect(cards.water.skills.reading.box).toBe(3);
});
