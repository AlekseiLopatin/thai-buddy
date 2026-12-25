import { test, expect, type Page } from "@playwright/test";
import { bargain, confirmScarfPrice } from "./market-browser";
import { createServer } from "node:http";

test("two independent browsers merge completed conversations once", async ({browser, baseURL}) => {
  test.skip(baseURL !== "http://127.0.0.1:3151", "Use the isolated sync config");
  const user = { id:"00000000-0000-4000-8000-000000000001", email:"buyer@example.invalid", app_metadata:{}, user_metadata:{}, aud:"authenticated" };
  let row = { id:user.id, username:"buyer", placed:true, xp:0, today_xp:0, updated_at:"r1", xp_sessions:[] as string[] };
  const first = await browser.newPage();
  const second = await browser.newPage();
  const auth = createServer((request,response) => {
    if (request.url !== "/auth/v1/user") return response.writeHead(404).end();
    response.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(user));
  });
  await new Promise<void>((resolve,reject) => {
    auth.once("error",reject).listen(54399,"127.0.0.1",resolve);
  });

  async function signIn(page:Page) {
    await page.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === baseURL) return route.continue();
      if (url.origin !== "http://127.0.0.1:54399") return route.abort();
      const respond = (json:unknown) => route.fulfill({json,headers:{"access-control-allow-origin":"*"}});
      if (url.pathname === "/auth/v1/token") return respond({access_token:"local-test",refresh_token:"fixture",expires_in:3600,token_type:"bearer",user});
      if (url.pathname === "/auth/v1/user") return respond(user);
      if (url.pathname !== "/rest/v1/profiles") return route.abort();
      if (req.method() === "GET") return respond([row]);
      if (req.method() !== "PATCH") return route.abort();
      if (url.searchParams.get("updated_at") !== "eq."+row.updated_at) return respond([]);
      row = {...row,...req.postDataJSON(),updated_at:row.updated_at+"x"};
      return respond([{updated_at:row.updated_at}]);
    });
    await page.addInitScript(() => sessionStorage.setItem("thai-buddy-muted-until",String(Date.now()+600000)));
    await page.goto(baseURL!);
    await page.locator("input[type=email]").fill(user.email);
    await page.locator("input[type=password]").fill("local-test-only");
    await page.locator("form button[type=submit]").click();
    await page.waitForURL("**/learn", {waitUntil:"domcontentloaded"});
    await page.getByRole("link",{name:/Conversations/}).click();
    await page.waitForURL("**/conversations", {waitUntil:"domcontentloaded"});
    await expect(page.getByRole("button",{name:"Bargaining"})).toBeVisible();
  }

  async function complete(page:Page) {
    await page.getByRole("button",{name:"Bargaining"}).click();
    await page.getByRole("button",{name:"Start conversation"}).click();
    for (const name of ["ขอดูผ้าพันคอค่ะ","เท่าไหร่","คะ","Check"]) {
      await page.getByRole("button",{name,exact:true}).click();
    }
    await confirmScarfPrice(page,true);
    await bargain(page,true);
    await page.getByRole("button",{name:"ยังไม่เอา ขอบคุณค่ะ",exact:true}).click();
  }

  try {
    await signIn(first);
    await signIn(second);
    await first.goto(baseURL + "/profile");
    let feedback;
    await first.route("http://127.0.0.1:54399/rest/v1/rpc/submit_feedback", route => {
      feedback = route.request().postDataJSON();
      return route.fulfill({status:204, headers:{"access-control-allow-origin":"*"}});
    });
    await first.getByRole("button", {name:"Feedback", exact:true}).click();
    await first.getByLabel("Category").selectOption("suggestion");
    await first.getByLabel("Message").fill("More examples");
    await first.getByRole("button",{name:"Send feedback"}).click();
    await expect(first.getByText("Thank you for your feedback!")).toBeVisible();
    expect(feedback).toEqual({p_id:expect.any(String),p_category:"suggestion",p_message:"More examples",p_exercise:null});
    await first.goto(baseURL + "/conversations");
    await complete(first);
    await expect.poll(()=>row.xp).toBe(20);
    await complete(second);
    await second.getByRole("button",{name:"Merge with account"}).click();
    await expect.poll(()=>row.xp).toBe(40);
    expect(new Set(row.xp_sessions).size).toBe(2);
    for (const page of [first,second]) {
      await page.goto(baseURL+"/learn");
      await expect(page.getByText("40/30 XP",{exact:true})).toBeVisible();
    }
    expect(row.today_xp).toBe(40);
  } finally {
    auth.close();
    await first.close();
    await second.close();
  }
});
