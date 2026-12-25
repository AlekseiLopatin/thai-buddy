import { expect, test, type Page } from "@playwright/test";
import { bargain, confirmScarfPrice } from "./market-browser";
import { SHORT_TWENTIES } from "../src/data/market";
import { marketMission, variants } from "../src/lib/conversation";
import { WORDS, WORD_BY_ID } from "../src/data/words";
import { displayThai } from "../src/lib/polite";
import { PRACTICE_TONES as TONES } from "../src/lib/letter-quiz";
import recordings from "../src/lib/recordings.json";

// Run against a local guest-only build. Never send browser traffic to a live service.
const origin = "http://127.0.0.1:" + Number(process.env.PLAYWRIGHT_PORT || 3138);
test.use({
  launchOptions: { channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  viewport: { width: 360, height: 780 },
});

async function openReview(page: Page, speech = true, recordings = false) {
  await page.route("**/*", route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  await page.addInitScript(({enabled, recordings}) => {
    // Legacy cases exercise synthesis and missing voices independently of the MP3 catalog.
    if (!recordings) Object.defineProperty(window, "Audio", { value: undefined });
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
        sessionStorage.setItem("rate", String(u.rate));
        u.dispatchEvent(new Event("start"));
      },
    } });
  }, {enabled:speech, recordings});
  await page.goto(origin + "/review");
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("without cloud configuration feedback is unavailable before typing", async ({page}) => {
  await openReview(page);
  for (const name of ["Report issue", "Feedback"]) {
    if (name === "Feedback") await page.goto(origin + "/profile");
    await button(page, name).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Feedback is unavailable in this version.");
    await expect(dialog.locator("form")).toHaveCount(0);
    await button(page, "Close").click();
    await expect(dialog).not.toBeVisible();
  }
});

async function trackPlayback(page: Page) {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => {
        sessionStorage.setItem("playing", new URL(this.src).pathname);
        sessionStorage.setItem("mp3Rate", String(this.playbackRate));
      }, {once:true});
      return play.call(this);
    };
  });
}

test("Pronunciation Guide plays the displayed vowel examples", async ({page}) => {
  await trackPlayback(page);
  await openReview(page, false, true);
  await page.goto(origin + "/letters");
  await page.getByText("Pronunciation Guide", {exact:true}).click();
  for (const [label, thai] of [
    ["ua: hǔa", "หัว"], ["uea: lót hâi lǔea", "ลดให้เหลือ"], ["uue: muue", "มือ"],
  ] as const) {
    const example = button(page, "Play " + label);
    await expect(example).toContainText(thai);
    await example.click();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("playing"))).toBe(recordings[thai]);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const exit of ["learn", "tones"]) {
  test("Letters releases reference audio on transition to " + exit, async ({page}) => {
    // Keep clips pending so a short recording cannot finish before navigation.
    await page.addInitScript(() => {
      const active = new Set<HTMLMediaElement>();
      const update = () => {
        document.body.dataset.activeClips = [...active].map(a => new URL(a.src).pathname).join(",");
      };
      HTMLMediaElement.prototype.play = async function () {
        active.add(this);
        update();
      };
      HTMLMediaElement.prototype.pause = function () {
        active.delete(this);
        update();
      };
    });
    await openReview(page, false, true);
    await page.goto(origin + "/letters");
    await page.getByText("Pronunciation Guide", {exact:true}).click();
    await button(page, "Play uea: lót hâi lǔea").click();
    const body = page.locator("body");
    await expect(body).toHaveAttribute("data-active-clips", recordings["ลดให้เหลือ"]);
    if (exit === "learn") {
      await page.locator('a[href="/learn"]').first().click();
      await expect(page).toHaveURL(origin + "/learn");
      await expect(body).toHaveAttribute("data-active-clips", "");
    } else {
      await button(page, "Practice tones").click();
      await expect(page.getByText("Which tone is this?")).toBeVisible();
      const paths = new Set(TONES.map(t => recordings[t.exampleThai as keyof typeof recordings]));
      await expect.poll(async () => paths.has(await body.getAttribute("data-active-clips") ?? "")).toBe(true);
    }
  });
}

for (const resume of ["manual", "timer"]) {
  test("Letters keeps examples visible while muted and restores playback: " + resume, async ({page}) => {
    await page.clock.install();
    await openReview(page);
    await page.evaluate(() => sessionStorage.setItem("thai-buddy-muted-until", String(Date.now() + 900000)));
    await page.goto(origin + "/letters");
    await page.getByText("Pronunciation Guide", {exact:true}).click();
    const example = button(page, "Play ua: hǔa");
    await expect(example).toBeVisible();
    await expect(example).toContainText("หัว");
    const muted = page.locator("main button:disabled");
    // 44 consonants, 21 vowels, 5 tone cards, 5 guide tones and 3 vowel contrasts.
    await expect(muted).toHaveCount(78);
    await expect(button(page, "Practice tones")).toBeEnabled();
    if (resume === "manual") await button(page, "Resume audio").click();
    else await page.clock.fastForward(900100);
    await expect(muted).toHaveCount(0);
    await example.click();
    expect(await page.evaluate(() => sessionStorage.getItem("spoken"))).toBe("หัว");
  });
}

test("MP3 playback without Thai voices, speed persistence and price variants", async ({page}) => {
  await trackPlayback(page);
  await openReview(page, false, true);
  await button(page, "0.75×").click();
  await button(page, "Play audio").click();
  const playing = () => page.evaluate(() => sessionStorage.getItem("playing"));
  await expect.poll(async () => [recordings["สวัสดีค่ะ"], recordings["ขอบคุณค่ะ"]]
    .includes(await playing() ?? "")).toBe(true);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("mp3Rate"))).toBe("0.75");
  await page.goto(origin + "/lesson/prices-3");
  await page.getByRole("button",{name:/Full price/}).click();
  await expect.poll(playing).toBe(recordings["ยี่สิบเอ็ดบาท"]);
  await page.getByRole("button",{name:/Fast speech/}).click();
  await expect.poll(playing).toBe(recordings["ยีบเอ็ดบาท"]);
  expect(await page.evaluate(() => sessionStorage.getItem("mp3Rate"))).toBe("0.75");
});

test("conversation speed is shared with review without system voices", async ({page}) => {
  await openReview(page, false, true);
  await button(page, "0.75×").click();
  await page.goto(origin + "/conversations");
  await button(page,"Start conversation").click();
  await expect(button(page, "0.75×")).toHaveAttribute("aria-pressed", "true");
  await button(page, "1×").click();
  await page.goto(origin + "/review");
  await expect(button(page, "1×")).toHaveAttribute("aria-pressed", "true");
});

test("rapid replay stops previous audio and loads only requested clips", async ({page}) => {
  const fetched = new Set<string>();
  page.on("request", req => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith("/audio/")) fetched.add(path);
  });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    const started = new Set<HTMLMediaElement>();
    HTMLMediaElement.prototype.play = function () {
      if ([...started].some(audio => !audio.paused)) sessionStorage.setItem("overlap", "true");
      started.add(this);
      return play.call(this);
    };
  });
  await openReview(page, false, true);
  await page.goto(origin + "/lesson/prices-3");
  await expect(page.getByText("Real Thai · 21")).toBeVisible();
  await page.getByRole("button", {name:/Full price/}).click();
  await page.getByRole("button", {name:/Fast speech/}).click();
  await expect.poll(() => fetched.has(recordings["ยีบเอ็ดบาท"])).toBe(true);
  expect(fetched.size).toBeLessThanOrEqual(4);
  expect(await page.evaluate(() => sessionStorage.getItem("overlap"))).toBeNull();
});

test("missing MP3 falls back to speech at the selected speed", async ({page}) => {
  await openReview(page, true, true);
  await page.route(origin + "/audio/**", route => route.fulfill({status:404}));
  await button(page, "0.75×").click();
  await button(page, "Play audio").click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("rate"))).toBe("0.75");
});

test("blocked autoplay keeps the manual MP3 replay button usable", async ({page}) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    // Playwright evaluations may themselves activate the page before playback.
    let clicked = false;
    document.addEventListener("click", () => { clicked = true; }, {capture:true, once:true});
    HTMLMediaElement.prototype.play = function () {
      if (!clicked) {
        sessionStorage.setItem("blocked", "yes");
        return Promise.reject(new DOMException("Blocked", "NotAllowedError"));
      }
      return play.call(this).then(() => sessionStorage.setItem("manual", "playing"));
    };
  });
  await openReview(page, false, true);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("blocked"))).toBe("yes");
  await button(page, "Play audio").click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("manual"))).toBe("playing");
});

test("full and fast 21 share one spelling and one listening card", async ({page}) => {
  await openReview(page);
  await page.goto(origin + "/lesson/prices-3");
  await expect(page.getByText("Real Thai · 21")).toBeVisible();
  const spoken = () => page.evaluate(() => sessionStorage.getItem("spoken"));
  await page.getByRole("button",{name:/Full price/}).click();
  expect(await spoken()).toBe("ยี่สิบเอ็ดบาท");
  await page.getByRole("button",{name:/Fast speech/}).click();
  expect(await spoken()).toBe("ยีบเอ็ดบาท");
  await expect(page.locator("body")).not.toContainText("ยีบเอ็ด");
  await page.evaluate(() => {
    const guest = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
    guest.state.srs = {n21:{box:1,due:1,skills:{listening:{box:1,due:1}}}};
    localStorage.setItem("thai-buddy-guest-v2",JSON.stringify(guest));
  });
  await page.goto(origin+"/review");
  await button(page,"Play audio").click();
  expect(await spoken()).toBe("ยีบเอ็ดบาท");
  await expect(page.locator("main")).not.toContainText("ยี่สิบเอ็ด");
  await button(page,"฿21").click();
  await button(page,"Check").click();
  await expect(page.locator("footer")).toContainText("ยี่สิบเอ็ดบาท");
  await button(page,"Continue").click();
  await expect(page.locator("dd")).toHaveText(["Not assessed","1/1","Not assessed","0"]);
  await expect(page.getByText("+12")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("thai-buddy-muted-until",String(Date.now()+900000)));
  await page.goto(origin+"/lesson/prices-3");
  await expect(page.getByRole("button",{name:/Fast speech/})).toBeDisabled();
  await expect(page.getByText("yîip-èt bàat",{exact:true})).toBeVisible();
});

test("spoken pronouns and shopping examples fit narrow screens", async ({page}) => {
  await openReview(page);
  await page.setViewportSize({width:320,height:680});
  await page.goto(origin+"/lesson/pronouns-1");
  await expect(page.getByText(/often leave out/)).toBeVisible();
  await button(page,"Next").click();
  await page.getByText("เมย์หิว").click();
  expect(await page.evaluate(()=>sessionStorage.getItem("spoken"))).toBe("เมย์หิว");
  for(let i=0;i<3;i++) await button(page,"Next").click();
  await expect(page.getByText("เราหิว",{exact:true})).toBeVisible();
  await expect(page.getByText("เราสองคนหิว",{exact:true})).toBeVisible();
  for(const id of ["prices-3","prices-5","shopping-1","shopping-2","shopping-3"]) {
    await page.goto(origin+"/lesson/"+id);
    await expect(button(page,"Next")).toBeVisible();
    for(let i=0;i<5;i++) {
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      if(i<4) await button(page,"Next").click();
    }
  }
});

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

for (const mode of ["audio", "muted", "missing voice"]) {
  test("market conversation: " + mode, async ({page}) => {
    if (mode === "audio") await page.setViewportSize({width:1280,height:800});
    await openReview(page, mode !== "missing voice");
    await page.goto(origin + "/learn");
    await page.getByRole("link", {name:/Conversations/}).click();
    const guest = () => page.evaluate(() => localStorage.getItem("thai-buddy-guest-v2"));
    const before = await guest();
    await button(page,"Start conversation").click();
    const title = page.locator("h1");
    await expect(title).toContainText("Buy ");
    const goal = await title.innerText();
    const choices = variants.map(v => marketMission("female",v)).filter(m => goal.includes(m.goal));
    const order = choices[0].order;
    if (mode === "missing voice") await expect(page.getByText(/Thai audio unavailable/)).toBeVisible();
    if (mode === "muted") await button(page,"I don’t know").click();
    else await button(page,"English").click();
    for (const tile of order) await button(page,tile.thai).filter({visible:true}).click();
    await button(page,"Check").click();
    await expect(page.locator("footer")).toContainText("How much");
    if (mode === "muted") await button(page,"I can’t listen right now").click();
    await button(page,"Ask to repeat").click();
    const log = page.getByRole("log");
    if (mode === "audio") {
      await expect(log).not.toContainText("บาท");
      expect(await page.evaluate(() => Number(sessionStorage.getItem("rate")))).toBeCloseTo(0.75);
    }
    const text = mode === "audio" ? await page.evaluate(() => sessionStorage.getItem("spoken")) :
      await log.locator("p[lang=th]").last().innerText();
    const m = choices.find(c => {
      const spoken = c.vendorLines()[1].thai;
      return text === spoken || text === spoken.replace("ยี่สิบ","ยีบ");
    })!;
    expect(m).toBeDefined();
    const right = "฿"+m.total;
    await page.locator("footer button").filter({hasText:/฿/}).filter({hasNotText:new RegExp("^"+right+"$")}).first().click();
    await expect(page.locator("footer")).toContainText("Try again");
    if (mode === "muted") {
      await button(page,"Resume audio").click();
      await expect(log).toContainText(m.vendorLines()[1].thai);
      await expect(button(page,"I can’t listen right now")).toBeVisible();
    }
    await button(page,right).click();
    const bag = mode === "audio" ? "yes" : "no";
    await page.getByRole("button",{name: new RegExp(m.replies[bag].english)}).click();
    await expect(log).toContainText(m.vendorLines(bag)[3].thai);
    expect(await guest()).toBe(before);
    await button(page,m.replies[m.payment].thai).click();
    const saved = await guest();
    const xp = mode === "muted" ? 5 : 8;
    if (SHORT_TWENTIES["n"+m.total]) await expect(log.locator("summary").first()).toContainText("Real Thai");
    const stored = JSON.parse(saved!).state;
    expect(stored).toMatchObject({xp:50+xp,todayXp:xp,streak:1,completedLessons:[]});
    expect(Object.keys(stored.srs["n"+m.total].skills)).toEqual([mode === "audio" ? "listening" : "reading"]);
    expect(stored.srs.seller_bag).toBeUndefined();
    await button(page,"View results").click();
    await expect(page.getByText("+"+xp+" XP",{exact:true})).toBeVisible();
    await expect(page.getByText("Daily goal: "+xp+"/30 XP")).toBeVisible();
    await expect(page.locator("dd")).toHaveText([mode === "muted" ? "Shown" : "With help","After retry","Your choice","Correct"]);
    await expect(page.locator("dl")).toContainText(mode === "audio" ? "Listening" : "Reading");
    await button(page,"Try another order").click();
    await expect(title).not.toHaveText(goal);
    expect(await guest()).toBe(saved);
    await page.reload();
    await expect(button(page,"Start conversation")).toBeVisible();
    expect(await guest()).toBe(saved);
    if (mode === "muted") {
      const id = "build:order-"+m.item+"-"+m.quantity;
      expect(stored.srs[id].skills.recall.box).toBe(1);
      expect(stored.srs.cls_fruit).toBeUndefined();
      await page.evaluate(key => {
        const data = JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!);
        const card = data.state.srs[key];
        card.skills.recall.due = 1;
        data.state.srs = {[key]:card};
        localStorage.setItem("thai-buddy-guest-v2",JSON.stringify(data));
      },id);
      await page.goto(origin+"/review");
      await expect(page.getByText("Build the sentence")).toBeVisible();
      await expect(page.locator("main")).toContainText("I'd like "+m.quantity+" "+m.item);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

async function askAndConfirm(page: Page, scarf = false) {
  await button(page,"เท่าไหร่").click();
  await button(page,"คะ").click();
  await button(page,"Check").click();
  const footer = page.locator("footer");
  await expect(footer).toContainText("How much in total?");
  await button(page,"Ask to repeat").click();
  if (scarf) return confirmScarfPrice(page);
  await button(page,"I don’t know").click();
  const price = Number((await footer.getByRole("status").innerText()).match(/฿(\d+)/)![1]);
  await button(page,"฿"+price).click();
}

test("Challenge on a narrow screen: revise, ask, confirm and pay",async ({page}) => {
  await page.setViewportSize({width:320,height:700});
  await openReview(page,false);
  await page.goto(origin+"/conversations");
  await button(page,"Challenge").click();
  await button(page,"Start conversation").click();
  const title = page.locator("h1");
  await expect(title).toContainText("Buy ");
  const goal = await title.innerText();
  const v = variants.find(v => goal.includes("Buy "+v.quantity+" "+v.item))!;
  const m = marketMission("female",v);
  const footer = page.locator("footer");
  await button(page,"Hint").click();
  for (const t of m.order) await button(page,t.thai).click();
  await button(page,"Check").click();
  await footer.locator("button span[lang=th]").first().click();
  await askAndConfirm(page);
  await button(page,m.replies.no.thai).click();
  await button(page,goal.includes("QR") ? m.replies.QR.thai : m.replies.cash.thai).click();
  await expect(footer).toContainText(/View results|Adjust your payment/);
  if (await footer.getByText("Adjust your payment").count())
    await button(page,"งั้นจ่ายเงินสดค่ะ").click();
  await button(page,"View results").click();
  await expect(page.locator("dd").nth(0)).toHaveText("With help");
  await expect(page.getByText(await page.locator("dd").count() === 7 ? "+15 XP" : "+14 XP",{exact:true})).toBeVisible();
  await expect(page.locator("dd").nth(2)).toHaveText("Correct");
  await expect(page.locator("dd").nth(3)).toHaveText("Shown");
  await expect(page.locator("dl")).toContainText("Reading");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const leave of [true,false]) test("souvenir stall: " + (leave ? "leave" : "buy"),async ({page}) => {
  await openReview(page);
  await page.goto(origin+"/conversations");
  await button(page,"Bargaining").click();
  await expect(page.getByText(/When to bargain/)).toBeVisible();
  await button(page,"Start conversation").click();
  const goal = page.locator("h1");
  await expect(goal).toContainText("scarf");
  const qr = (await goal.innerText()).includes("QR");
  await button(page,"ขอดูหมวกค่ะ").click();
  const footer = page.locator("footer");
  await footer.getByText("ขอดูผ้าพันคอค่ะ",{exact:true}).click();
  await askAndConfirm(page,true);
  const discount = await bargain(page);
  await button(page,leave ? "ยังไม่เอา ขอบคุณค่ะ" : "ตกลง เอาค่ะ").click();
  if (!leave) {
    await button(page,"เอาถุงค่ะ").click();
    await button(page,qr ? "สแกนจ่ายค่ะ" : "จ่ายเงินสดค่ะ").click();
  }
  await button(page,"View results").click();
  await expect(page.locator("dd")).toHaveCount((leave ? 5 : 7) + Number(discount));
  await expect(page.getByText("+18 XP",{exact:true})).toBeVisible();
  await expect(page.locator("dd").first()).toHaveText("After retry");
  await expect(page.locator("dd").nth(2)).toHaveText("Correct");
  await expect(page.locator("main")).toContainText(leave ? "No purchase" : "Purchase complete!");
});

test("new bargaining rounds earn XP once each, even when declining",async ({page}) => {
  await openReview(page);
  await page.goto(origin+"/conversations");
  await button(page,"Bargaining").click();
  await button(page,"Start conversation").click();
  for (const daily of [20,40]) {
    await button(page,"ขอดูผ้าพันคอค่ะ").click();
    await askAndConfirm(page,true);
    await bargain(page);
    await button(page,"ยังไม่เอา ขอบคุณค่ะ").click();
    await button(page,"View results").click();
    await expect(page.getByText("+20 XP",{exact:true})).toBeVisible();
    await expect(page.getByText("Daily goal: "+daily+"/30 XP")).toBeVisible();
    await button(page,"Try another order").click();
  }
  await page.goto(origin + "/learn");
  await expect(page.getByText("40/30 XP",{exact:true})).toBeVisible();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem("thai-buddy-guest-v2")!).state);
  expect(data).toMatchObject({xp:90,streak:1,todayXp:40});
  expect(data.srs.stall_discount.skills.recall.box).toBe(1);
});

async function pauseConversation(page: Page) {
  await openReview(page);
  await page.goto(origin + "/conversations");
  await button(page,"Start conversation").click();
  await button(page,"I can’t listen right now").click();
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("spoken"));
}

const spokenText = (page: Page) => page.evaluate(() => sessionStorage.getItem("spoken"));

test("conversation pause spans restart, reload, lessons, review and tones", async ({page}) => {
  await pauseConversation(page);
  await button(page,"‹ Conversations").click();
  await button(page,"Challenge").click();
  await button(page,"Start conversation").click();
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.reload();
  await button(page,"Start conversation").click();
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.goto(origin + "/lesson/greetings-1");
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.goto(origin + "/review");
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.goto(origin + "/letters");
  await button(page,"Train").click();
  await expect(page.getByText("Tone practice needs audio.")).toBeVisible();
  expect(await spokenText(page)).toBeNull();
  await page.goto(origin + "/conversations");
  await button(page,"Start conversation").click();
  await button(page,"Resume audio").click();
  await expect.poll(() => spokenText(page)).toContain("สวัสดี");
  await page.goto(origin + "/review");
  await expect(button(page,"Play audio")).toBeVisible();
});

test("the 15 minute timer waits for the next seller turn", async ({page}) => {
  await page.clock.install();
  await pauseConversation(page);
  await page.clock.fastForward(14 * 60_000);
  await button(page,"‹ Conversations").click();
  await button(page,"Bargaining").click();
  await button(page,"Start conversation").click();
  await expect(button(page,"Resume audio")).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByText("Reading mode")).toBeVisible();
  expect(await spokenText(page)).toBeNull();
  await button(page,"ขอดูผ้าพันคอค่ะ").click();
  await expect.poll(() => spokenText(page)).toMatch(/^ได้(ค่ะ|ครับ)$/);
});

for (const route of ["/lesson/greetings-1","/letters"]) {
  test("expiry alone cannot start audio on "+route,async ({page}) => {
    await page.clock.install();
    await pauseConversation(page);
    await page.goto(origin+route);
    if (route === "/letters") await button(page,"Train").click();
    await expect(button(page,"Resume audio")).toBeVisible();
    await page.clock.fastForward(15*60_000+100);
    await expect(button(page,"Resume audio")).toHaveCount(0);
    expect(await spokenText(page)).toBeNull();
  });
}
