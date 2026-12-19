import { WORD_BY_ID as words } from "@/data/words";
import { displayThai, politeParticle } from "./polite";
import { shuffle } from "./exercises";
import type { Gender } from "./types";

export const stages = ["Ordering", "Understanding prices", "Responding to questions", "Payment"];
export type Line = { thai: string; roman: string; english: string; speech?: string; fastRoman?: string };
export type Payment = "cash" | "QR";
export type Bag = "yes" | "no";
export type Result = "Correct" | "With help" | "After retry" | "Shown";

const fruit = ["mango", "orange", "apple"] as const;
// Sample per-piece prices in baht.
const rates = { mango: [15, 20, 30], orange: [10, 15], apple: [15, 20] };
export const twenties = Array.from({length:9}, (_,i) => 21+i);
export const scarfPrices = [80,100,120,150,200,250,300];
const totals = [10, 15, 20, ...twenties, 30, 40, 45, 50, 60, 75, 90, ...scarfPrices];

export function amount(value: number) {
  if (value === 100) return { thai: "หนึ่งร้อย", roman: "nùeng-ráawy" };
  return words["n" + value];
}

export function say(thai: string, roman: string, english: string, gender: Gender, question = false): Line {
  const end = politeParticle(gender, question ? "question" : "statement");
  return { thai: thai + end.thai, roman: roman + " " + end.roman, english };
}

export function phrase(id: string, gender: Gender): Line {
  return { ...displayThai(words[id], gender), english: words[id].en };
}

export const variants = fruit.flatMap(item => [...rates[item], ...twenties].flatMap(rate =>
  (twenties.includes(rate) ? [1] : [1,2,3,4,5]).flatMap(quantity => (["cash","QR"] as const).flatMap(payment =>
    (["female","male"] as const).map(vendor => ({item, quantity, payment, vendor, total: rate * quantity}))))));

export function marketMission(user: Gender, variant: typeof variants[number]) {
  const {item, quantity, payment, vendor, total} = variant;
  const count = words["n" + quantity];
  const product = words[item];
  const noun = product.en + (quantity === 1 ? "" : item === "mango" ? "es" : "s");
  const goal = quantity + " " + noun;
  const price = amount(total);
  const order = [words.want, product, count, words.cls_fruit, politeParticle(user,"statement")];
  const tiles = shuffle(order.map((_, i) => i));
  if (tiles.every((id, i) => id === i)) tiles.reverse();
  const greeting = phrase("hello", vendor);
  const opening = phrase("seller_want", vendor);
  const method = (choice: Payment) => choice === "cash"
    ? say("จ่ายเงินสด", "jàai ngoen sòt", "I'll pay in cash.", user)
    : say("สแกนจ่าย", "sà-gaaen jàai", "I'll scan to pay.", user);
  const payQuestion = say("จ่ายยังไง", "jàai yang-ngai", "How would you like to pay?", vendor, true);
  return {
    ...variant,
    goal: "Buy " + goal + " and pay " + (payment === "QR" ? "by QR code." : "in cash."),
    icon: product.emoji,
    repeat: phrase("ph_again", user),
    order,
    tiles,
    prices: shuffle([total, ...shuffle((twenties.includes(total) ? twenties : totals).filter(n => n !== total)).slice(0,3)]),
    replies: {
      order: {thai:order.map(b => b.thai).join(""), roman:order.map(b => b.roman).join(" "), english:goal + ", please."},
      price: say(price.thai + "บาทใช่ไหม", price.roman + " bàat châi mǎi", "฿" + total + ", right?", user, true),
      yes: say("เอาถุง","ao thǔng","Yes, a bag, please.",user),
      no: say("ไม่เอาถุง","mâi ao thǔng","No bag, thank you.",user),
      cash: method("cash"), QR: method("QR"),
    },
    vendorLines(bag?: Bag): Line[] {
      const bagCheck = bag === "yes"
        ? say("ใส่ถุงให้นะ","sài thǔng hâi ná","I'll bag it for you.",vendor,true)
        : say("ไม่ใส่ถุงนะ","mâi sài thǔng ná","No bag, then.",vendor,true);
      return [
        {thai:greeting.thai+" "+opening.thai, roman:greeting.roman+" · "+opening.roman, english:"Hello! What would you like?"},
        say(price.thai + "บาท",price.roman + " bàat","฿" + total + " in total.",vendor),
        phrase("seller_bag",vendor),
        {thai:bagCheck.thai+" "+payQuestion.thai,roman:bagCheck.roman+" · "+payQuestion.roman,english:bagCheck.english+" "+payQuestion.english},
        phrase("thanks",vendor),
      ];
    },
  };
}

export type Mission = ReturnType<typeof marketMission>;

export function newMission(user: Gender, prior?: Mission) {
  const choices = variants.filter(v => !prior || prior.item !== v.item || prior.quantity !== v.quantity || prior.payment !== v.payment);
  return marketMission(user, choices[Math.floor(Math.random() * choices.length)]);
}
