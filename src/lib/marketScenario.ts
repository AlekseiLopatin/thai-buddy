import { WORD_BY_ID as words } from "@/data/words";
import { SHORT_TWENTIES } from "@/data/market";
import { amount, scarfPrices, twenties, marketMission, newMission, phrase, say, stages, variants, type Line, type Mission } from "./conversation";
import { shuffle } from "./exercises";
import type { Gender } from "./types";

export type Mode = "Guided" | "Challenge" | "Bargaining";
type Event = "stock" | "quantity" | "extra";
type Answer = { line: Line; id?: string; label?: string; wrong?: boolean };
export type Question = {
  skill: string; target: string; prompt: string; seller: Line; tip: string;
  answers: Answer[]; price?: boolean;
  build?: { tiles: string[]; order: string[]; short?: Line; parts?: {id:string; distractor?:string}[] };
};
type Plan = { event: Event; cashOnly: boolean; discount: boolean; speechRoll?: number };
export type Scenario = ReturnType<typeof createScenario>;

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

export function shouldUseFastPrice(mode: Mode, roll: number) {
  return roll < (mode === "Guided" ? 0.2 : mode === "Challenge" ? 0.5 : 0);
}

const discounts = [10,20] as const;

// Usually include both possible offers, so remembering the discount sizes
// doesn't identify the answer. Occasionally allow either price at the far end.
export function discountOptions(original: number, reduced: number) {
  const [high,low] = discounts.map(d => original - d);
  const lower = shuffle([2,5,8,10,15,20].map(d => low - d));
  const higher = shuffle([2,3,5,7,8].map(d => high + d));
  const roll = Math.random();
  if (roll < 0.1) {
    const outside = reduced === high ? higher : lower;
    return shuffle([reduced, ...outside.slice(0,3)]);
  }
  const extras = roll < 0.5 ? lower : roll < 0.9 ? higher : [lower[0],higher[0]];
  return shuffle([low,high,extras[0],extras[1]]);
}

export function createScenario(user: Gender, mode: Mode, prior?: Mission, plan: Plan = {
  event: pick(["stock", "quantity", "extra"] as const),
  cashOnly: Math.random() < 0.5,
  discount: Math.random() < 0.5,
}) {
  const guided = mode === "Guided";
  const scarf = mode === "Bargaining";
  const cashOnly = mode === "Challenge" && plan.cashOnly;
  const fast = shouldUseFastPrice(mode, plan.speechRoll ?? Math.random());
  const single = plan.event === "stock" && Math.random() < 0.75;
  const variant = pick(variants.filter(v => (!cashOnly || v.payment === "QR") &&
    (scarf || (v.item !== prior?.item && (single ? twenties.includes(v.total) : v.quantity === 3 || v.quantity === 4)))));
  const base = guided ? newMission(user, prior) : marketMission(user, scarf ?
    {...variant, total: pick(scarfPrices.filter(n => n !== prior?.total))} : variant);
  const reduced = scarf && plan.discount ? base.total - pick([...discounts]) : base.total;
  const deal = amount(reduced);
  const dealOptions = reduced < base.total ? discountOptions(base.total,reduced) : [];
  const {vendor, payment, item, quantity, replies} = base;
  const buyer = (th: string, roman: string, en: string, question = false) => say(th,roman,en,user,question);
  const seller = (th: string, roman: string, en: string, question = false) => say(th,roman,en,vendor,question);
  const goal = scarf ? "Ask about a scarf, try for a discount and decide. Pay " +
    (payment === "QR" ? "by QR." : "in cash.") : guided ? base.goal :
    base.goal.replace("and pay", "and try to pay");
  const order = base.order.map(t => t.thai);
  const other = item === "apple" ? "orange" : "apple";
  const parts = [
    {id:"want"}, {id:item, distractor:words[other].thai},
    {id:"n"+quantity, distractor:words.n2.thai}, {id:"cls_fruit", distractor:"คน"},
  ];
  const tiles = guided ? base.tiles.map(i => order[i]) :
    shuffle([...order, ...parts.flatMap(p => p.distractor ? [p.distractor] : [])]);
  const ask = phrase("ph_howmuch",user);
  const askTiles = ["ราคา","เท่าไหร่",ask.thai.slice("ราคาเท่าไหร่".length)];
  const priceBuild = { order: askTiles, short: phrase("howmuch",user), tiles: shuffle([...askTiles,"ถุง","ลูก"]) };
  const reverseItem = Math.random() < 0.5;
  const reverseOffer = Math.random() < 0.5;
  const ready = seller("ได้","dâai","Sure.");
  const options: Answer[] = [];
  const baskets: Record<string, Mission> = {};
  function offer(id: string, line: Line, product: Mission["item"], n: number) {
    const rate = product === item ? base.total / quantity : quantity === 1 ? pick(twenties) : 15;
    baskets[id] = marketMission(user, { item:product, quantity:n, total:rate*n, vendor, payment });
    options.push({id,line});
  }

  let event: Question | undefined;
  if (mode === "Challenge") {
    if (plan.event === "stock") {
      const [a,b] = (["apple","orange","mango"] as const).filter(f => f !== item);
      for (const f of [a,b]) {
        const w = words[f];
        offer(f,buyer("เอา"+w.thai+"แทน","ao "+w.roman+" thaaen","I'll take "+w.en+" instead."),f,quantity);
      }
      event = {skill:"Out of stock", target:"stall_stock", prompt:"Choose a substitute", answers:options,
        seller:seller(words[item].thai+"หมด รับ"+words[a].thai+"หรือ"+words[b].thai+"แทนไหม",
          words[item].roman+" mòt · ráp "+words[a].roman+" rǔue "+words[b].roman+" thaaen mǎi",
          "We're out of "+item+". Would you like "+a+" or "+b+" instead?",true),
        tip:"หมด means sold out. Choose either fruit and use แทน (instead)."};
    } else if (plan.event === "quantity") {
      offer("one",buyer("เอาลูกเดียว","ao lûuk diao","Just one."),item,1);
      offer("two",buyer("เอาสองลูก","ao sǎawng lûuk","Two, please."),item,2);
      event = {skill:"Changing quantity", target:"stall_left",prompt:"Revise your order",answers:options,
        seller:seller("เหลือแค่สองลูก รับกี่ลูก","lǔue khâae sǎawng lûuk · ráp gìi lûuk","Only two left. How many would you like?",true),
        tip:"เหลือ means left. Ask for one (ลูกเดียว) or two (สองลูก)."};
    } else {
      offer("more",buyer("เอาเพิ่มอีกลูก","ao phôoem ìik lûuk","One more, please."),item,quantity+1);
      offer("enough",buyer("พอแล้ว","phaaw láaeo","That's enough."),item,quantity);
      event = {skill:"Anything else?", target:"seller_more",prompt:"Reply to the seller",answers:options,
        seller:phrase("seller_more",vendor),tip:"เพิ่ม means more. พอแล้ว means that's enough."};
    }
  }

  // Build the next transcript from stable choices. Replaying audio never rerolls a price.
  function path(ids: string[]) {
    const steps: Question[] = [];
    const basket = baskets[ids[1]] ?? base;
    const lines = basket.vendorLines(ids.includes("bag") ? "yes" : "no");
    const first = base.vendorLines()[0];
    if (scarf) {
      steps.push({skill:"Choosing a scarf", target:"stall_scarf",seller:first,prompt:"Choose your item",
        tip:"ผ้าพันคอ means scarf. ขอดู asks to see something.",
        answers:[{line:phrase("stall_scarf",user)},
          {line:buyer("ขอดูหมวก","khǎaw duu mùak","May I see a hat?"),wrong:true}]});
    } else {
      steps.push({skill:stages[0], target:"build:order-"+item+"-"+quantity,seller:first,prompt:"Build your order",build:{order,tiles,parts},
        tip:"Start with เอา, then fruit, number, ลูก and the polite ending.",answers:[{line:replies.order}]});
      if (event) steps.push(event);
    }
    if (!guided) steps.push({skill:"Asking the price", target:"ph_howmuch",seller:ready,prompt:"Ask the price",build:priceBuild,
      tip:"ราคา means price. เท่าไหร่ means how much. End with a polite question particle.",answers:[{line:ask}]});
    const short = SHORT_TWENTIES["n"+basket.total];
    if (short) {
      lines[1].fastRoman = lines[1].roman.replace(amount(basket.total).roman,short.roman);
      if (fast) lines[1].speech = lines[1].thai.replace(amount(basket.total).thai,short.speech);
    }
    steps.push({skill:stages[1], target:"n" + basket.total,price:true,seller:lines[1],prompt:"How much in total?",
      tip:"The amount comes before บาท (baht).",
      answers:basket.prices.map(n => ({line:basket.replies.price,label:"฿"+n,wrong:n!==basket.total}))});

    const left = ids.includes("leave");
    if (scarf) {
      steps.push({skill:"Asking for a discount", target:"stall_discount",seller:seller("ใช่","châi","That's right."),prompt:"Ask politely",
        tip:"ลด means reduce. หน่อย softens the request. Ask once and respect the answer.",
        answers:[{line:ask,wrong:true},{line:phrase("stall_discount",user)}]});
      if (plan.discount) {
        const confirm = buyer(deal.thai+"บาทใช่ไหม",deal.roman+" bàat châi mǎi","฿"+reduced+", right?",true);
        steps.push({skill:"Discounted price", target:"n"+reduced, price:true, prompt:"Confirm the new price",
          seller:seller("ลดให้เหลือ"+deal.thai+"บาท","lót hâi lǔue "+deal.roman+" bàat","I can do ฿"+reduced+"."),
          tip:"The amount after เหลือ is the new total, not the discount.",
          answers:dealOptions.map(n => ({line:confirm,label:"฿"+n,wrong:n!==reduced}))});
      }
      steps.push({skill:"Responding to the offer", target:plan.discount ? "stall_deal" : "stall_fixed",prompt:"Decide whether to buy",
        seller:plan.discount ? seller("ใช่ ราคานี้เลย","châi raa-khaa níi looei","Yes, that's the final price.") :
          seller("ลดไม่ได้ ราคานี้เลย","lót mâi dâai · raa-khaa níi looei","Sorry, the price is fixed."),
        tip:"ตกลง accepts the price. ยังไม่เอา politely passes. Both are fine.",
        answers:[{line:buyer("ตกลง เอา","tòk long · ao","Okay, I'll take it.")},
          {line:buyer("ยังไม่เอา ขอบคุณ","yang mâi ao · khàawp khun","Not today, thank you."),id:"leave"}]});
    }
    if (!left) {
      steps.push({skill:stages[2], target:"seller_bag",seller:lines[2],prompt:guided ? "Would you like a bag?" : "Reply to the seller",
        tip:"เอาถุง accepts a bag. ไม่เอาถุง declines it.",
        answers:[{line:replies.yes,id:"bag"},{line:replies.no,id:"noBag"}]});
      const pay = (method: string) => (["cash","QR"] as const).map(p => ({line:replies[p],wrong:p!==method}));
      steps.push({skill:stages[3], target:payment === "QR" ? "scan" : "cash",seller:lines[3],prompt:"Choose how to pay",
        tip:"เงินสด means cash. สแกน means scan. Check your mission.",answers:pay(payment)});
      if (cashOnly) steps.push({skill:"Cash only", target:"stall_cash",prompt:"Adjust your payment",
        seller:phrase("stall_cash",vendor),
        tip:"รับแต่ means only accepts. Switch to เงินสด (cash).",answers:[{line:buyer("งั้นจ่ายเงินสด","ngán jàai ngoen sòt","Then I’ll pay in cash.")},{line:replies.QR,wrong:true}]});
    }
    if (scarf && reverseItem) steps[0].answers.reverse();
    if (scarf && reverseOffer) steps[3].answers.reverse();
    const total = scarf ? reduced : basket.total;
    const receipt = left ? "Scarf · No purchase" :
      (scarf ? "Scarf" : basket.replies.order.english) + " · ฿" + total + " · " + (cashOnly ? "cash" : payment);
    const cashNow = cashOnly && ids.length >= steps.length - 1;
    const title = cashNow ? basket.goal.replace("by QR code.", "in cash.") :
      basket === base ? goal : basket.goal.replace("and pay", "and try to pay");
    return {steps, receipt, left, closing:lines[4], title, icon:scarf ? "🧣" : basket.icon};
  }
  return {mode,base,path};
}
