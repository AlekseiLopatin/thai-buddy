import { ALL_LESSONS } from "./curriculum";
import { WORD_BY_ID } from "./words";
import { politeParticle } from "../lib/polite";
import type { Gender, Level } from "../lib/types";

export type Block = { thai: string; roman: string; meaning: string; role: string };
export interface Builder {
  id: string;
  lessonId: string;
  level: Level;
  scene: string;
  english: string;
  blocks: Block[];
  tip: string;
  question?: boolean;
  alternatives?: number[][];
  extras?: Block[];
}

function part(thai: string, roman: string, meaning: string, role: string): Block {
  return { thai, roman, meaning, role };
}
function word(id: string, role = "Noun", meaning?: string) {
  const w = WORD_BY_ID[id];
  return part(w.thai, w.roman, meaning ?? w.en, role);
}

const want = word("want", "Verb", "I'd like");
const request = part("ขอ", "khǎaw", "may I have", "Request");
const one = word("n1", "Number");
const two = word("n2", "Number");
const cup = word("glass", "Classifier", "cup");
const fruit = word("cls_fruit", "Classifier", "fruit");
const go = part("ไป", "bpai", "go", "Verb");
const very = part("มาก", "mâak", "very", "Modifier");
const today = word("today", "Time");
const tomorrow = word("tomorrow", "Time");
const we = word("we", "Subject", "we");
const thisOne = part("อันนี้", "an-níi", "this one", "Topic");
const have = part("มี", "mii", "have", "Verb");
const question = part("ไหม", "mǎi", "yes/no question", "Question");
const please = part("หน่อย", "nàwy", "please", "Softener");
const like = part("ชอบ", "châawp", "like", "Verb");
const countTip = "Put the item before the number, then add the classifier.";
const timeTip = "The time can come first or last. Keep the verb and destination together.";
const pain = part("ปวด", "bpùat", "ache", "Verb");
const at = part("ที่", "thîi", "at", "Preposition");
const stay = part("อยู่", "yùu", "stay", "Verb");

function task(lessonId: string, scene: string, english: string, blocks: Block[], tip: string,
  options: Pick<Builder,"question" | "extras" | "alternatives"> = {}): Builder {
  const lesson = ALL_LESSONS.find(l => l.id === lessonId)!;
  return { id: "build:" + lessonId, lessonId, level: lesson.level, scene, english, blocks, tip, ...options };
}

// Blocks are authored units, not Thai text split by spaces. Alternative orders
// reference the content blocks only; the polite particle always comes last.
export const BUILDERS = [
  task("greetings-1", "After a favour", "Thank you very much.", [word("thanks","Expression"),very], "มาก strengthens the expression before it."),
  task("greetings-2", "Greeting a neighbour", "Hello, how are you?", [word("hello","Greeting"),word("howareyou","Question")], "Greet the person before asking how they are.", {question:true}),
  task("greetings-3", "At checkout", "No, thank you.", [word("no_offer","Refusal","I don't want it"),word("thanks","Thanks")], "ไม่เอา declines an offer. ขอบคุณ thanks the person."),
  task("numbers-1", "Buying water", "Two bottles of water, please.", [part("เอาน้ำ","ao náam","I'd like water","Request"),part("สองขวด","sǎawng khùat","two bottles","Quantity")], countTip),
  task("numbers-2", "At the market", "Six mangoes, please.", [part("เอามะม่วง","ao má-mûang","I'd like mangoes","Request"),part("หกลูก","hòk lûuk","six fruits","Quantity")], countTip),
  task("numbers-3", "At a stall", "Twenty baht.", [word("n20","Number"),word("baht","Currency")], "The currency follows the amount."),
  task("numbers-4", "At the bank", "One hundred thousand baht.", [part("หนึ่งแสน","nùeng sǎaen","one hundred thousand","Amount"),word("baht","Currency")], "หนึ่งแสน is one unit of a hundred thousand."),
  task("colors-1", "Choosing a shirt", "I'd like the green one.", [want,part("สีเขียว","sǐi khǐaw","green","Colour")], "สี goes before a colour name."),
  task("colors-2", "Choosing a bag", "I'd like the white one.", [want,part("สีขาว","sǐi khǎao","white","Colour")], "เอา introduces your choice."),
  task("pronouns-1", "Speaking for your group", "We're going home.", [we,part("กลับบ้าน","glàp bâan","go home","Action")], "Here เรา means we. With a friend, the same words could mean I'm going home."),
  task("prices-1", "At the stall", "Thirteen baht.", [word("n13","Amount"),word("baht","Currency")],"สิบ comes first in the teens."),
  task("prices-2", "At the stall", "Nineteen baht.", [word("n19","Amount"),word("baht","Currency")],"สิบเก้า is 19, not 90."),
  task("prices-3", "At the stall", "Twenty-one baht.", [word("n21","Amount"),word("baht","Currency")],"Even if you hear yîip-èt, the standard spelling is ยี่สิบเอ็ด."),
  task("prices-4", "At the stall", "Eighty baht.", [word("n80","Amount"),word("baht","Currency")],"แปดสิบ is eight tens."),
  task("prices-5", "At the stall", "One hundred and fifty baht.", [word("n150","Amount"),word("baht","Currency")],"Say the hundreds before the tens."),
  task("shopping-1", "At a vegetable stall", "Half a kilo of tomatoes, please.", [want,word("tomato"),word("half_kilo","Weight")],"For produce sold by weight, put the weight after the item."),
  task("shopping-2", "At checkout", "Can I pay in cash?", [word("pay","Verb"),word("cash"),part("ได้ไหม","dâai mǎi","can I?","Question")],"Put ได้ไหม after the action to ask if it is possible.",{question:true}),
  task("shopping-3", "At checkout", "How much is it altogether?", [word("total","Total"),part("กี่","gìi","how many","Question"),word("baht","Currency")],"กี่บาท asks how many baht. ทั้งหมด introduces the total.",{question:true}),

  task("food-1", "At a café", "One bottle of water, please.", [request,word("water"),part("หนึ่งขวด","nùeng khùat","one bottle","Quantity")],countTip),
  task("food-2", "At a café", "I'd like iced tea.", [want,word("tea"),part("เย็น","yen","cold","Modifier")], "เย็น after a drink means cold, not evening."),
  task("fruits-1", "Buying fruit", "One pineapple, please.", [want,word("pineapple"),part("หนึ่งลูก","nùeng lûuk","one fruit","Quantity")],countTip),
  task("fruits-2", "Shopping", "Do you have grapes?", [have,word("grapes"),question],"มี ... ไหม asks whether something is available.",{question:true}),
  task("vegetables-1", "Ordering lunch", "No garlic, please.", [part("ไม่","mâi","not","Negation"),part("ใส่","sài","add","Verb"),word("garlic")],"Put ไม่ before the verb you want to negate."),
  task("vegetables-2", "At the market", "Do you have corn?", [have,word("corn"),question],"ไหม turns the statement into a yes/no question.",{question:true}),
  task("family-1", "Introducing family", "This is my mother.", [part("นี่","nîi","this","Subject"),part("คือ","khuue","is","Link"),word("mother")],"นี่คือ introduces a person or thing."),
  task("animals-1", "Talking about pets", "I have two dogs.", [have,word("dog"),part("สองตัว","sǎawng dtua","two animals","Quantity")],"ตัว counts animals."),
  task("time-1", "Making plans", "We're going tomorrow.", [we,go,tomorrow],timeTip,{alternatives:[[2,0,1]]}),
  task("time-2", "At a hotel", "I'm staying for two days.", [stay,two,word("day","Unit")],"Put the number before the time unit."),
  task("time-3", "Talking about a stay", "I'm staying for one year.", [stay,one,word("year","Unit")],"The duration follows อยู่."),
  task("body-1", "At the clinic", "My hand hurts.", [part("เจ็บ","jèp","hurts","Verb"),word("hand")],"เจ็บ comes before the part that hurts."),
  task("body-2", "At the dentist", "I have a toothache.", [pain,word("teeth")],"ปวด followed by a body part describes an ache."),

  task("market-1", "Checking the price", "How much is this one?", [thisOne,word("price"),word("howmuch","Question","how much")],"State what you are asking about before ราคาเท่าไหร่.",{question:true}),
  task("market-2", "After lunch", "This one is very tasty.", [thisOne,word("delicious","Description"),very],"มาก follows the description."),
  task("places-1", "Making plans", "We're going to school today.", [we,go,word("school"),today],timeTip,{alternatives:[[3,0,1,2],[0,3,1,2]]}),
  task("transport-1", "Travel plans", "We're going by boat.", [we,go,part("โดย","dooi","by","Preposition"),word("boat")],"โดย introduces the mode of transport."),
  task("restaurant-1", "Ordering food", "Please make it not spicy.", [request,part("แบบ","bàaep","style","Specifier"),word("notspicy","Description")],"ขอแบบ ... asks for a particular version."),
  task("restaurant-2", "At lunch", "May I have a fork, please?", [request,word("fork"),please],"ขอ ... หน่อย is a polite request, not a yes/no question."),
  task("directions-1", "In a taxi", "Please turn right here.", [part("เลี้ยว","líao","turn","Verb"),word("right","Direction"),part("ตรงนี้","dtrong níi","here","Location")],"Keep the turn and direction together.",{alternatives:[[2,0,1]]}),
  task("directions-2", "Finding a restaurant", "The restaurant is near the school.", [word("restaurant"),part("อยู่","yùu","is located","Verb"),word("near","Location"),word("school")],"อยู่ใกล้ links the place to the nearby landmark."),
  task("counting-1", "Buying fruit", "Two oranges, please.", [want,word("orange"),two,fruit],countTip),
  task("counting-2", "At a café", "I'd like two cups of tea.", [want,word("tea"),two,cup],countTip),
  task("counting-3", "Ordering lunch", "Two plates of rice, please.", [request,word("rice"),two,word("plate","Classifier")],countTip),
  task("phrases-1", "Asking for help", "Excuse me, where is the toilet?", [word("sorry","Opener","excuse me"),part("ห้องน้ำ","hâwng-náam","toilet","Noun"),part("อยู่ที่ไหน","yùu thîi-nǎi","where is","Question")],"Place the location question after the place.",{question:true}),
  task("phrases-2", "At a stall", "This one is too expensive.", [thisOne,word("expensive","Description"),part("ไป","bpai","too","Modifier")],"ไป after an adjective can mean excessively."),

  task("feelings-1", "After work", "We're very tired today.", [today,we,word("tired","Description"),very],"มาก follows เหนื่อย. The time can also go at the end.",{alternatives:[[1,2,3,0],[1,0,2,3]],extras:[word("hungry","Description")]}),
  task("verbs-1", "At a café", "I like drinking cold water.", [like,word("drink","Verb"),word("water"),part("เย็น","yen","cold","Modifier")],"ชอบ introduces an activity. เย็น describes the drink.",{extras:[word("eat","Verb")]}),
  task("concepts-1", "Talking about work", "Today we're working at home.", [today,we,part("ทำ","tham","do","Verb"),word("work"),at,word("house","Place","home")],"ทำงาน means to work. ที่ introduces the location.",{alternatives:[[1,2,3,4,5,0],[1,0,2,3,4,5]],extras:[word("school"),tomorrow]}),
  task("concepts-2", "Talking about reading", "I like reading Thai books at home.", [like,part("อ่าน","àan","read","Verb"),word("book"),part("ภาษาไทย","phaa-sǎa thai","Thai language","Description"),at,word("house","Place","home")],"The language follows the book. Keep ที่บ้าน together.",{alternatives:[[4,5,0,1,2,3]],extras:[word("phone"),word("market")]}),
];

export const REVIEW_BUILDERS: Builder[] = [...BUILDERS, ...["mango","orange","apple"].flatMap(item =>
  [1,2,3,4,5].map(n => ({
    id: "build:order-" + item + "-" + n, lessonId: "__conversation__", level: 3 as const,
    scene: "At the fruit stall", tip: countTip,
    english: "I'd like " + n + " " + item + (n === 1 ? "" : item === "mango" ? "es" : "s") + ".",
    blocks: [want, word(item), word("n" + n, "Number"), fruit],
  })))];

export function blocksFor(task: Builder, gender: Gender): Block[] {
  const ending = politeParticle(gender, task.question ? "question" : "statement");
  return [...task.blocks, part(ending.thai, ending.roman, "polite ending", "Particle")];
}

export function accepts(task: Builder, answer: Block[], gender: Gender) {
  const blocks = blocksFor(task, gender);
  const last = blocks.length - 1;
  const orders = [blocks.map((_,i) => i), ...(task.alternatives ?? []).map(order => [...order,last])];
  return orders.some(order => order.length === answer.length &&
    order.every((index,i) => blocks[index].thai === answer[i].thai));
}
