import { test, expect } from "@playwright/test";

for (const outcome of ["success", "failure"]) {
  test("late feedback " + outcome + " remains visible after closing", async ({page, baseURL}) => {
    test.skip(baseURL !== "http://127.0.0.1:3151", "Use the isolated sync config");
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const ids: string[] = [];
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL) return route.continue();
      if (url.href !== "http://127.0.0.1:54399/rest/v1/rpc/submit_feedback") return route.abort();
      ids.push(route.request().postDataJSON().p_id);
      await pending;
      await route.fulfill({status:outcome === "failure" && ids.length === 1 ? 400 : 204,
        headers:{"access-control-allow-origin":"*"}});
    });
    await page.addInitScript(() => {
      sessionStorage.setItem("thai-buddy-mode", "guest");
      localStorage.setItem("thai-buddy-guest-v2", JSON.stringify({id:"guest-test", version:1,
        state:{name:"Tester", placed:true, xp:0}}));
    });
    const button = (name:string) => page.getByRole("button", {name, exact:true});
    const lesson = outcome === "success";
    const trigger = button(lesson ? "Report issue" : "Feedback");
    await page.goto(lesson ? "/lesson/greetings-1" : "/profile");
    await trigger.click();
    await page.getByLabel("Category").selectOption("technical");
    await page.getByLabel("Message").fill("Test delivery");
    await button("Send feedback").click();
    try {
      await expect.poll(() => ids.length).toBe(1);
      if (lesson) {
        await button("Close").click();
        await button("Next").click();
      } else {
        await page.keyboard.press("Escape");
      }
      await expect(page.getByRole("dialog")).toBeHidden();
    } finally {
      release();
    }
    await expect(page.getByRole("status").filter({hasText:lesson ? "Thank you" : "not confirmed"})).toBeVisible();
    if (lesson) {
      await trigger.click();
      await expect(page.getByLabel("Message")).toHaveValue("");
      expect(ids).toHaveLength(1);
    } else {
      await trigger.click();
      await expect(page.getByLabel("Message")).toHaveValue("Test delivery");
      await button("Retry").click();
      await button("Done").click();
      expect(ids).toEqual([ids[0],ids[0]]);
    }
  });
}

test("guest feedback preserves the exercise, retries once and sends only the intended fields", async ({page,baseURL}) => {
  test.skip(baseURL !== "http://127.0.0.1:3151", "Use the isolated sync config");
  const requests: Record<string,string | null>[] = [];
  await page.setViewportSize({width:320, height:700});
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) return route.continue();
    if (url.href !== "http://127.0.0.1:54399/rest/v1/rpc/submit_feedback") return route.abort();
    requests.push(route.request().postDataJSON());
    return route.fulfill({status:requests.length === 1 ? 400 : 204, headers:{"access-control-allow-origin":"*"}});
  });
  await page.addInitScript(() => {
    sessionStorage.setItem("thai-buddy-mode","guest");
    const due = {box:1,due:1,skills:{listening:{box:1,due:1}}};
    localStorage.setItem("thai-buddy-guest-v2", JSON.stringify({id:"guest-test",version:1,
      state:{name:"PrivateName",placed:true,xp:30,srs:{hello:due,thanks:due}}}));
  });
  const button = (name:string) => page.getByRole("button",{name,exact:true});
  const dialog = page.getByRole("dialog");
  const snapshot = () => page.evaluate(() => localStorage.getItem("thai-buddy-guest-v2"));
  await page.goto("/lesson/greetings-1");
  await button("Report issue").click();
  const before = await snapshot();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("option")).toHaveCount(6);
  await page.getByLabel("Category").selectOption("pronunciation");
  await page.getByLabel("Message").fill("   ");
  await expect(button("Send feedback")).toBeDisabled();
  await page.getByLabel("Message").fill("  เสียง  ");
  await page.keyboard.press("Escape");
  await button("Report issue").click();
  await button("Send feedback").click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("  เสียง  ");
  await button("Retry").click();
  await button("Done").click();
  expect(requests).toHaveLength(2);
  expect(requests[0]).toEqual({p_id:expect.any(String),p_message:"เสียง",p_category:"pronunciation",
    p_exercise:"lesson:greetings-1:teach:hello"});
  expect(requests[1]).toEqual(requests[0]);
  expect(await snapshot()).toEqual(before);
  await page.evaluate(() => localStorage.setItem("thai-buddy-theme","dark"));
  for (const [url, context] of [["/profile",null],["/diagnostic","diagnostic:"],["/review","review:"],["/letters","letters-tones:"]] as const) {
    await page.goto(url);
    if (url === "/letters") await button("Practice tones").click();
    await button(context ? "Report issue" : "Feedback").click();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByLabel("Category").selectOption("other");
    await page.getByLabel("Message").fill("Test");
    await button("Send feedback").click();
    await button("Done").click();
    expect(requests.at(-1)?.p_exercise).toEqual(context ? expect.stringContaining(context) : null);
  }
});
