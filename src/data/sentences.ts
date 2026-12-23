import { WORD_BY_ID } from "./words";
import { politeParticle } from "../lib/polite";
import type { Gender } from "../lib/types";

export interface Sentence {
  target: string;
  alternatives: string[];
  scene: string;
  english: string;
  thai: string;
  roman: string;
  note: string;
  ending: "statement" | "question";
}

// The blank takes the dictionary stem, even when a standalone word is polite.
// The sentence owns exactly one final particle.
function line(target: string, alternatives: string, scene: string, english: string,
  thai: string, roman: string, note: string, ending: Sentence["ending"] = "statement"): Sentence {
  return { target, alternatives: alternatives.split(" "), scene, english, thai, roman, note, ending };
}

export const SENTENCES: Sentence[] = [
  line("n11","n10 n12 n15","At a stall","This one is eleven baht.","อันนี้_บาท","an-níi _ bàat","Eleven ends in เอ็ด."),
  line("n16","n6 n10 n19","At a stall","This one is sixteen baht.","อันนี้_บาท","an-níi _ bàat","สิบ before หก makes sixteen."),
  line("n21","n11 n20 n22","At a fruit stall","An orange costs twenty-one baht.","ส้มลูกละ_บาท","sôm lûuk lá _ bàat","ลูกละ means per fruit. You might hear yîip-èt for twenty-one."),
  line("n90","n9 n19 n60","Buying fruit","Ninety baht per kilo.","กิโลละ_บาท","gì-loo lá _ bàat","เก้าสิบ is nine tens. สิบเก้า is nineteen."),
  line("n45","n35 n40 n50","Paying","The total is forty-five baht.","ทั้งหมด_บาท","tháng-mòt _ bàat","ทั้งหมด signals the total."),
  line("per_kilo","per_piece half_kilo kilo","Buying mangoes","How much are mangoes per kilo?","มะม่วง_เท่าไหร่","má-mûang _ thâo-rài","กิโลละ asks about the rate per kilo, not the price of a single fruit.","question"),
  line("cash","change kilo piece","Paying","I'll pay in cash.","จ่าย_","jàai _","เงินสด is cash. เงินทอน is the change you receive."),
  line("bag","cash piece kilo","At checkout","One bag, please.","ขอ_หนึ่งใบ","khǎaw _ nùeng bai","ใบ counts bags here."),
  line("thanks", "hello yes bye", "After receiving help", "Thank you for helping.", "_ที่ช่วย", "_ thîi chûai", "ที่ช่วย adds what you are grateful for."),
  line("imfine", "sorry hello bye", "Catching up", "I'm fine, thank you.", "_ ขอบคุณ", "_ khàawp-khun", "สบายดี answers a question about how you are."),
  line("no_offer", "yes no_stock no_permission", "At checkout", "I don't want a bag.", "_ถุง", "_ thǔng", "ไม่เอา declines an offer. ถุง is a bag."),
  line("n2", "n1 n3 n5", "At a café", "Two coffees, please.", "เอากาแฟ_แก้ว", "ao gaa-faae _ gâaew", "The number comes before the cup classifier แก้ว."),
  line("n6", "n7 n8 n9", "Booking a table", "A table for six, please.", "ขอโต๊ะสำหรับ_คน", "khǎaw dtó sǎm-ràp _ khon", "คน counts people after the number."),
  line("n30", "n20 n50 n10", "At a stall", "This one is thirty baht.", "อันนี้_บาท", "an-níi _ bàat", "บาท follows the amount."),
  line("n10000", "n1000 n100000 n1000000", "Rent", "The rent is ten thousand baht.", "ค่าเช่าหนึ่ง_บาท", "khâa-châo nùeng _ bàat", "หนึ่งหมื่น is one unit of ten thousand."),
  line("yellow", "black red green", "Choosing a shirt", "I'd like the yellow one.", "เอาสี_", "ao sǐi _", "สี introduces a colour."),
  line("we", "you heshe i_m", "Speaking for your group", "We're going to the market.", "_ไปตลาด", "_ bpai dtà-làat", "Here เรา means we. With friends, เรา can also mean I."),
  line("coffee", "rice egg water", "At a café", "One cup of coffee, please.", "เอา_หนึ่งแก้ว", "ao _ nùeng gâaew", "The drink goes before the quantity."),
  line("rice", "egg water noodles", "Ordering lunch", "One plate of rice, please.", "ขอ_หนึ่งจาน", "khǎaw _ nùeng jaan", "ขอ makes a request. จาน counts plates."),
  line("ice", "milk coffee tea", "Ordering a drink", "No ice, please.", "ไม่เอา_", "mâi ao _", "ไม่เอา comes before what you decline."),
  line("mango", "banana orange watermelon", "At a fruit stall", "Two mangoes, please.", "เอา_สองลูก", "ao _ sǎawng lûuk", "ลูก counts individual mangoes."),
  line("apple", "coconut pineapple orange", "Shopping", "How much is one apple?", "_ลูกละเท่าไหร่", "_ lûuk lá thâo-rài", "ลูกละ asks for the price per fruit.", "question"),
  line("chili", "carrot garlic tomato", "At a food stall", "Please leave out the chili.", "ไม่ใส่_", "mâi sài _", "ไม่ใส่ asks someone not to add an ingredient."),
  line("mushroom", "onion corn vegetable", "At the market", "Do you have mushrooms?", "มี_ไหม", "mii _ mǎi", "มี ... ไหม asks whether something is available.", "question"),
  line("friend", "mother father older_sib", "Introducing someone", "This is my friend.", "นี่คือ_", "nîi khuue _", "นี่คือ introduces someone or something."),
  line("cat", "dog elephant bird", "Talking about pets", "I have three cats.", "มี_สามตัว", "mii _ sǎam dtua", "ตัว counts animals."),
  line("tomorrow", "today yesterday morning", "Making plans", "See you tomorrow.", "แล้วเจอกัน_", "láaew jooe gan _", "The time expression follows the farewell."),
  line("month", "week day night", "Travel plans", "I'm staying for two months.", "อยู่สอง_", "yùu sǎawng _", "Put the time unit after the number."),
  line("ear", "eye nose mouth", "At the clinic", "My ear hurts.", "เจ็บ_", "jèp _", "เจ็บ comes before the body part here."),
  line("head", "foot teeth hand", "At the clinic", "I have a headache.", "ปวด_", "bpùat _", "ปวดหัว means to have a headache."),
  line("howmuch", "expensive cheap price", "At the market", "How much is this one?", "อันนี้_", "an-níi _", "เท่าไหร่ asks for an amount.", "question"),
  line("delicious", "cheap expensive price", "After lunch", "The noodles are tasty.", "ก๋วยเตี๋ยว_", "gǔay-dtǐaw _", "อร่อย follows the food it describes."),
  line("hospital", "school market restaurant", "In a taxi", "To the hospital, please.", "ไป_", "bpai _", "ไป comes before the destination."),
  line("train", "boat car airplane", "Travel plans", "I'm going by train.", "ไปโดย_", "bpai dooi _", "โดย introduces the means of travel."),
  line("menu", "water ice rice", "At a restaurant", "May I have the menu?", "ขอ_หน่อย", "khǎaw _ nàwy", "หน่อย softens a request."),
  line("spoon", "fork plate glass", "At lunch", "One spoon, please.", "ขอ_หนึ่งคัน", "khǎaw _ nùeng khan", "คัน counts spoons here."),
  line("left", "right straight here", "Giving directions", "Please turn left.", "เลี้ยว_", "líao _", "เลี้ยว means to turn."),
  line("near", "far here there", "Finding a hotel", "The hotel is near the market.", "โรงแรมอยู่_ตลาด", "roong-raaem yùu _ dtà-làat", "ใกล้ means near. Compare ไกล, far."),
  line("cls_bottle", "cls_people cls_animal cls_sheet", "Buying water", "Three bottles of water, please.", "เอาน้ำสาม_", "ao náam sǎam _", "ขวด counts bottles."),
  line("count_rice1", "count_water1 count_beer2 count_coffee2", "Ordering food", "I'd like one plate of rice.", "เอา_", "ao _", "The order is item, number, classifier."),
  line("ph_again", "ph_toilet ph_howmuch ph_nevermind", "You missed what someone said", "Sorry, could you say that again?", "ขอโทษ _", "khǎaw-thôot _", "อีกครั้ง means one more time.", "question"),
  line("ph_discount", "ph_again ph_howmuch ph_toilet", "Bargaining", "Can you give a discount on this one?", "อันนี้_", "an-níi _", "ลด means reduce. ได้ไหม asks if it is possible.", "question"),
  line("tired", "happy sad hungry", "After work", "I'm very tired today.", "วันนี้_มาก", "wan-níi _ mâak", "วันนี้ sets the time for the sentence."),
  line("drink", "walk sleep run", "Taking a break", "I'd like to drink water.", "อยาก_น้ำ", "yàak _ náam", "อยาก comes before the action you want to do."),
  line("language", "time work country", "Meeting someone", "I speak a little Thai.", "พูด_ไทยได้นิดหน่อย", "phûut _ thai dâai nít-nàwy", "ภาษาไทย is the Thai language."),
  line("phone", "book time work", "Lost property", "I lost my phone.", "ทำ_หาย", "tham _ hǎai", "ทำ ... หาย means to lose something."),
];

export function renderSentence(line: Sentence, gender: Gender) {
  const word = WORD_BY_ID[line.target];
  const particle = politeParticle(gender, line.ending);
  return {
    prompt: line.thai.replace("_", " ____ ") + particle.thai,
    thai: line.thai.replace("_", word.thai) + particle.thai,
    roman: line.roman.replace("_", word.roman) + " " + particle.roman,
  };
}
