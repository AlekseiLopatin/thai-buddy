import type { Word } from "../lib/types";

// Keep conventional spelling on screen. The short form is a pronunciation
// cue for Thai speech synthesis, not an alternative spelling to memorise.
export const SHORT_TWENTIES: Record<string, { speech: string; roman: string }> = {
  n21: { speech: "ยีบเอ็ด", roman: "yîip-èt" },
  n22: { speech: "ยีบสอง", roman: "yîip-sǎawng" },
  n23: { speech: "ยีบสาม", roman: "yîip-sǎam" },
  n24: { speech: "ยีบสี่", roman: "yîip-sìi" },
  n25: { speech: "ยีบห้า", roman: "yîip-hâa" },
  n26: { speech: "ยีบหก", roman: "yîip-hòk" },
  n27: { speech: "ยีบเจ็ด", roman: "yîip-jèt" },
  n28: { speech: "ยีบแปด", roman: "yîip-bpàaet" },
  n29: { speech: "ยีบเก้า", roman: "yîip-gâao" },
};

function number(value: number, thai: string, roman: string, en: string, usage?: string): Word {
  return {id: "n" + value, thai, roman, en, emoji: String(value), category:"Prices", level:1, usage};
}

export const PRICES: Word[] = [
  number(11,"สิบเอ็ด","sìp-èt","eleven","10 is สิบ. For 11, add เอ็ด (èt), not หนึ่ง. Compare 21 and 31 later."),
  number(12,"สิบสอง","sìp-sǎawng","twelve","From 12 to 19, say ten followed by the last digit."),
  number(13,"สิบสาม","sìp-sǎam","thirteen"),
  number(14,"สิบสี่","sìp-sìi","fourteen"),
  number(15,"สิบห้า","sìp-hâa","fifteen","Listen for the order: สิบห้า is 15, ห้าสิบ is 50."),
  number(16,"สิบหก","sìp-hòk","sixteen"),
  number(17,"สิบเจ็ด","sìp-jèt","seventeen"),
  number(18,"สิบแปด","sìp-bpàaet","eighteen"),
  number(19,"สิบเก้า","sìp-gâao","nineteen"),
  number(0,"ศูนย์","sǔun","zero","Say ศูนย์ for a zero in a phone number. In a price like 20, just say ยี่สิบ."),
  number(21,"ยี่สิบเอ็ด","yîi-sìp-èt","twenty-one"),
  number(22,"ยี่สิบสอง","yîi-sìp-sǎawng","twenty-two","Listen for the last syllable: sǎawng means two."),
  number(23,"ยี่สิบสาม","yîi-sìp-sǎam","twenty-three"),
  number(25,"ยี่สิบห้า","yîi-sìp-hâa","twenty-five"),
  number(29,"ยี่สิบเก้า","yîi-sìp-gâao","twenty-nine"),
  number(40,"สี่สิบ","sìi-sìp","forty","From 30 to 90, the multiplier comes before สิบ. Compare สี่สิบ (40) and สิบสี่ (14)."),
  number(60,"หกสิบ","hòk-sìp","sixty"),
  number(70,"เจ็ดสิบ","jèt-sìp","seventy"),
  number(80,"แปดสิบ","bpàaet-sìp","eighty"),
  number(90,"เก้าสิบ","gâao-sìp","ninety","Compare เก้าสิบ (90) and สิบเก้า (19)."),
  number(31,"สามสิบเอ็ด","sǎam-sìp-èt","thirty-one","Like 11 and 21, this ends in เอ็ด. Compare สามสิบ (30)."),
  number(35,"สามสิบห้า","sǎam-sìp-hâa","thirty-five"),
  number(45,"สี่สิบห้า","sìi-sìp-hâa","forty-five","A seller adds บาท after the amount: สี่สิบห้าบาท."),
  number(99,"เก้าสิบเก้า","gâao-sìp-gâao","ninety-nine"),
  number(150,"หนึ่งร้อยห้าสิบ","nùeng-ráawy-hâa-sìp","one hundred and fifty","One hundred plus fifty. You may also hear ร้อยห้าสิบ."),
];

function item(id: string, thai: string, roman: string, en: string, emoji: string,
  usage: string, polite?: Word["polite"]): Word {
  return { id, thai, roman, en, emoji, usage, polite, isPhrase: true, category:"Shopping", level:3 };
}

export const SHOPPING: Word[] = [
  item("kilo","กิโล","gì-loo","kilo","⚖️","Short for กิโลกรัม (kilogram) when buying by weight. You may hear just โล."),
  item("half_kilo","ครึ่งกิโล","khrûeng gì-loo","half a kilo","⚖️","ครึ่ง means half. ครึ่งโล is a common shorter form."),
  item("per_kilo","กิโลละ","gì-loo lá","per kilo","⚖️","ละ introduces the price for each unit. Compare ลูกละ for individual fruit."),
  item("per_piece","ชิ้นละ","chín lá","per piece","🏷️","ชิ้น is a piece. A slice of watermelon can be sold by the piece."),
  item("piece","ชิ้น","chín","piece","🍉","Use ชิ้น for a cut piece and ลูก for a whole watermelon."),
  item("cash","เงินสด","ngoen sòt","cash","💵","จ่ายเงินสด means to pay in cash."),
  item("scan","สแกน","sà-gaaen","scan","📱","At checkout this often means scanning a payment QR code."),
  item("pay","จ่าย","jàai","pay","💳","จ่าย comes before the payment method."),
  item("qr_pay","สแกนจ่ายได้ไหม","sà-gaaen jàai dâai mǎi","can I pay by QR code?","📱","Ask before scanning. ได้ไหม asks whether it is possible.","question"),
  item("change","เงินทอน","ngoen thaawn","change from a payment","🪙","The money you get back after paying in cash."),
  item("bag","ถุง","thǔng","bag","🛍️","ไม่เอาถุง declines a bag."),
  item("seller_want","รับอะไรดี","ráp à-rai dii","what would you like?","🧺","A seller invites you to order. Answer with เอา and the item.","question"),
  item("seller_bag","รับถุงไหม","ráp thǔng mǎi","would you like a bag?","🛍️","A seller offers a bag. Accept with เอา or decline with ไม่เอา.","question"),
  item("seller_more","รับอะไรเพิ่มไหม","ráp à-rai phôoem mǎi","anything else?","🧺","เพิ่ม means more. พอแล้ว means that is enough.","question"),
  item("total","ทั้งหมด","tháng-mòt","in total","🧾","Listen for the final price after ทั้งหมด."),
];

// Review targets outside the course. Do not shift existing lesson boundaries.
export const MARKET_REVIEW: Word[] = [
  number(24,"ยี่สิบสี่","yîi-sìp-sìi","twenty-four"),
  number(26,"ยี่สิบหก","yîi-sìp-hòk","twenty-six"),
  number(27,"ยี่สิบเจ็ด","yîi-sìp-jèt","twenty-seven"),
  number(28,"ยี่สิบแปด","yîi-sìp-bpàaet","twenty-eight"),
  number(110,"หนึ่งร้อยสิบ","nùeng-ráawy-sìp","one hundred and ten"),
  number(130,"หนึ่งร้อยสามสิบ","nùeng-ráawy-sǎam-sìp","one hundred and thirty"),
  number(140,"หนึ่งร้อยสี่สิบ","nùeng-ráawy-sìi-sìp","one hundred and forty"),
  number(180,"หนึ่งร้อยแปดสิบ","nùeng-ráawy-bpàaet-sìp","one hundred and eighty"),
  number(190,"หนึ่งร้อยเก้าสิบ","nùeng-ráawy-gâao-sìp","one hundred and ninety"),
  number(200,"สองร้อย","sǎawng-ráawy","two hundred"),
  number(230,"สองร้อยสามสิบ","sǎawng-ráawy-sǎam-sìp","two hundred and thirty"),
  number(240,"สองร้อยสี่สิบ","sǎawng-ráawy-sìi-sìp","two hundred and forty"),
  number(250,"สองร้อยห้าสิบ","sǎawng-ráawy-hâa-sìp","two hundred and fifty"),
  number(280,"สองร้อยแปดสิบ","sǎawng-ráawy-bpàaet-sìp","two hundred and eighty"),
  number(290,"สองร้อยเก้าสิบ","sǎawng-ráawy-gâao-sìp","two hundred and ninety"),
  number(300,"สามร้อย","sǎam-ráawy","three hundred"),
  item("stall_deal","ลดให้เหลือ","lót hâi lǔea","I'll reduce it to…","🏷️","The new total comes after เหลือ."),
  number(75,"เจ็ดสิบห้า","jèt-sìp-hâa","seventy-five"),
  number(120,"หนึ่งร้อยยี่สิบ","nùeng-ráawy-yîi-sìp","one hundred and twenty"),
  item("stall_scarf","ขอดูผ้าพันคอ","khǎaw duu phâa phan khaaw","may I see a scarf?","🧣","ขอดู asks to see an item.","statement"),
  item("stall_discount","ลดหน่อยได้ไหม","lót nàwy dâai mǎi","could you lower the price a little?","🏷️","หน่อย softens the request.","question"),
  item("stall_stock","หมด","mòt","sold out","📦","Used after the product name."),
  item("stall_left","เหลือแค่สองลูก","lǔea khâae sǎawng lûuk","only two pieces of fruit left","🍊","เหลือ means left."),
  item("stall_cash","รับแต่เงินสด","ráp tàae ngoen sòt","cash only","💵","รับแต่ means only accepts.","statement"),
  item("stall_fixed","ลดไม่ได้","lót mâi dâai","I can't lower the price","🏷️","Accept a refusal politely.","statement"),
  item("stall_offer","ลดให้เหลือเก้าสิบบาท","lót hâi lǔea gâao-sìp bàat","I can reduce it to 90 baht","🏷️","เหลือ introduces the new price.","statement"),
];

export const MARKET_LESSONS: Record<string, string> = {
  "prices-1":"11 to 15", "prices-2":"16 to 19 & zero", "prices-3":"21 in fast speech",
  "prices-4":"Tens to 90", "prices-5":"Mixed prices",
  "shopping-1":"Buying by weight", "shopping-2":"Cash or QR?", "shopping-3":"At the stall",
};
