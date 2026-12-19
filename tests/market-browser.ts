import { expect, type Page } from "@playwright/test";
import { amount, scarfPrices } from "../src/lib/conversation";

export async function confirmScarfPrice(page:Page, muted=false) {
  const footer = page.locator("footer");
  await expect(footer).toContainText(/How much in total|Confirm the new price/);
  const text = muted ? await page.getByRole("log").locator("p[lang=th]").last().innerText()
    : await page.evaluate(()=>sessionStorage.getItem("spoken"));
  const prices = [...new Set(scarfPrices.flatMap(n=>[n,n-10,n-20]))].sort((a,b)=>b-a);
  const price = prices.find(n=>text?.includes(amount(n).thai+"บาท"));
  expect(price, text ?? "no spoken price").toBeDefined();
  await footer.getByRole("button",{name:"฿"+price,exact:true}).click();
}

export async function bargain(page:Page, muted=false) {
  await page.getByRole("button",{name:"ลดหน่อยได้ไหมคะ",exact:true}).click();
  const footer = page.locator("footer");
  await expect(footer).toContainText(/Confirm the new price|Decide whether to buy/);
  const discounted = await footer.getByText("Confirm the new price").isVisible();
  if (discounted) await confirmScarfPrice(page,muted);
  return discounted;
}
