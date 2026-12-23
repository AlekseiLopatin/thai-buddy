import { Word } from "@/lib/types";
import { MARKET_REVIEW, PRICES, SHOPPING } from "./market";

/**
 * Seed vocabulary. The "picture" for each word is an emoji glyph (or, for numbers,
 * the numeral itself) — an open, non-AI-generated set that renders everywhere.
 * Every picture is always shown together with its English label in the UI.
 * Aimed at expats living in Thailand: practical, real-life vocabulary.
 */
export const WORDS: Word[] = [
  // ---------- Level 1 — Absolute Beginner ----------
  // Greetings & basics
  { id: "hello", thai: "สวัสดี", roman: "sà-wàt-dii", en: "hello", emoji: "👋", category: "Greetings", level: 1, polite: "statement" },
  { id: "thanks", thai: "ขอบคุณ", roman: "khàawp-khun", en: "thank you", emoji: "🙏", category: "Greetings", level: 1, polite: "statement" },
  { id: "yes", thai: "ใช่", roman: "châi", en: "yes, that's right", emoji: "✅", category: "Greetings", level: 1, polite: "statement", usage: "Confirm a fact, for example when asked if this is your order." },
  { id: "no", thai: "ไม่ใช่", roman: "mâi châi", en: "no, that's not right", emoji: "❌", category: "Greetings", level: 1, polite: "statement", usage: "“Is this your order?” Use this to correct a guess, not to decline an offer." },
  // Thais rarely say ลาก่อน in daily life; "แล้วเจอกัน" (see you) is the natural friendly farewell.
  { id: "bye", thai: "แล้วเจอกัน", roman: "láaew jooe gan", en: "see you / bye", emoji: "👋", category: "Greetings", level: 1, polite: "statement" },
  { id: "sorry", thai: "ขอโทษ", roman: "khǎaw-thôot", en: "sorry / excuse me", emoji: "😔", category: "Greetings", level: 1, polite: "statement" },

  // Numbers — ones
  { id: "n1", thai: "หนึ่ง", roman: "nùeng", en: "one", emoji: "1", category: "Numbers", level: 1 },
  { id: "n2", thai: "สอง", roman: "sǎawng", en: "two", emoji: "2", category: "Numbers", level: 1 },
  { id: "n3", thai: "สาม", roman: "sǎam", en: "three", emoji: "3", category: "Numbers", level: 1 },
  { id: "n4", thai: "สี่", roman: "sìi", en: "four", emoji: "4", category: "Numbers", level: 1 },
  { id: "n5", thai: "ห้า", roman: "hâa", en: "five", emoji: "5", category: "Numbers", level: 1 },
  { id: "n6", thai: "หก", roman: "hòk", en: "six", emoji: "6", category: "Numbers", level: 1 },
  { id: "n7", thai: "เจ็ด", roman: "jèt", en: "seven", emoji: "7", category: "Numbers", level: 1 },
  { id: "n8", thai: "แปด", roman: "bpàaet", en: "eight", emoji: "8", category: "Numbers", level: 1 },
  { id: "n9", thai: "เก้า", roman: "gâao", en: "nine", emoji: "9", category: "Numbers", level: 1 },
  { id: "n10", thai: "สิบ", roman: "sìp", en: "ten", emoji: "10", category: "Numbers", level: 1 },
  // Numbers — tens
  { id: "n20", thai: "ยี่สิบ", roman: "yîi-sìp", en: "twenty", emoji: "20", category: "Numbers", level: 1 },
  { id: "n30", thai: "สามสิบ", roman: "sǎam-sìp", en: "thirty", emoji: "30", category: "Numbers", level: 1 },
  { id: "n50", thai: "ห้าสิบ", roman: "hâa-sìp", en: "fifty", emoji: "50", category: "Numbers", level: 1 },
  // Numbers — big
  { id: "n100", thai: "ร้อย", roman: "ráawy", en: "hundred", emoji: "100", category: "Numbers", level: 1 },
  { id: "n1000", thai: "พัน", roman: "phan", en: "thousand", emoji: "1,000", category: "Numbers", level: 1 },
  { id: "n10000", thai: "หมื่น", roman: "mùuen", en: "ten thousand", emoji: "10,000", category: "Numbers", level: 1 },
  { id: "n100000", thai: "แสน", roman: "sǎaen", en: "hundred thousand", emoji: "100,000", category: "Numbers", level: 1 },
  { id: "n1000000", thai: "ล้าน", roman: "láan", en: "million", emoji: "1,000,000", category: "Numbers", level: 1 },

  ...PRICES,

  // Colors
  { id: "red", thai: "แดง", roman: "daaeng", en: "red", emoji: "🔴", category: "Colors", level: 1 },
  { id: "blue", thai: "น้ำเงิน", roman: "nám-ngoen", en: "blue", emoji: "🔵", category: "Colors", level: 1 },
  { id: "green", thai: "เขียว", roman: "khǐaw", en: "green", emoji: "🟢", category: "Colors", level: 1 },
  { id: "yellow", thai: "เหลือง", roman: "lǔeang", en: "yellow", emoji: "🟡", category: "Colors", level: 1 },
  { id: "black", thai: "ดำ", roman: "dam", en: "black", emoji: "⚫", category: "Colors", level: 1 },
  { id: "white", thai: "ขาว", roman: "khǎao", en: "white", emoji: "⚪", category: "Colors", level: 1 },

  // ---------- Level 2 — Newcomer ----------
  // Food & drink
  { id: "rice", thai: "ข้าว", roman: "khâao", en: "rice", emoji: "🍚", category: "Food", level: 2 },
  { id: "water", thai: "น้ำ", roman: "náam", en: "water", emoji: "💧", category: "Food", level: 2, usage: "The vowel is long here, but often shorter in compounds such as น้ำเงิน (blue)." },
  { id: "coffee", thai: "กาแฟ", roman: "gaa-faae", en: "coffee", emoji: "☕", category: "Food", level: 2 },
  { id: "egg", thai: "ไข่", roman: "khài", en: "egg", emoji: "🥚", category: "Food", level: 2 },
  { id: "noodles", thai: "ก๋วยเตี๋ยว", roman: "gǔay-dtǐaw", en: "noodles", emoji: "🍜", category: "Food", level: 2 },
  { id: "chicken_food", thai: "ไก่", roman: "gài", en: "chicken", emoji: "🍗", category: "Food", level: 2 },

  // Fruits
  { id: "banana", thai: "กล้วย", roman: "glûay", en: "banana", emoji: "🍌", category: "Fruits", level: 2 },
  { id: "orange", thai: "ส้ม", roman: "sôm", en: "orange", emoji: "🍊", category: "Fruits", level: 2 },
  { id: "mango", thai: "มะม่วง", roman: "má-mûang", en: "mango", emoji: "🥭", category: "Fruits", level: 2 },
  { id: "watermelon", thai: "แตงโม", roman: "dtaaeng-moo", en: "watermelon", emoji: "🍉", category: "Fruits", level: 2 },
  { id: "pineapple", thai: "สับปะรด", roman: "sàp-bpà-rót", en: "pineapple", emoji: "🍍", category: "Fruits", level: 2 },
  { id: "coconut", thai: "มะพร้าว", roman: "má-phráao", en: "coconut", emoji: "🥥", category: "Fruits", level: 2 },
  { id: "grapes", thai: "องุ่น", roman: "à-ngùn", en: "grapes", emoji: "🍇", category: "Fruits", level: 2 },
  { id: "apple", thai: "แอปเปิล", roman: "áep-bpôen", en: "apple", emoji: "🍎", category: "Fruits", level: 2 },

  // Vegetables
  { id: "vegetable", thai: "ผัก", roman: "phàk", en: "vegetable", emoji: "🥬", category: "Vegetables", level: 2 },
  { id: "tomato", thai: "มะเขือเทศ", roman: "má-khǔea-thêet", en: "tomato", emoji: "🍅", category: "Vegetables", level: 2 },
  { id: "carrot", thai: "แครอท", roman: "khaae-ràwt", en: "carrot", emoji: "🥕", category: "Vegetables", level: 2 },
  { id: "chili", thai: "พริก", roman: "phrík", en: "chili", emoji: "🌶️", category: "Vegetables", level: 2 },
  { id: "garlic", thai: "กระเทียม", roman: "grà-thiam", en: "garlic", emoji: "🧄", category: "Vegetables", level: 2 },
  { id: "onion", thai: "หอมใหญ่", roman: "hǎawm-yài", en: "onion", emoji: "🧅", category: "Vegetables", level: 2 },
  { id: "mushroom", thai: "เห็ด", roman: "hèt", en: "mushroom", emoji: "🍄", category: "Vegetables", level: 2 },
  { id: "corn", thai: "ข้าวโพด", roman: "khâao-phôot", en: "corn", emoji: "🌽", category: "Vegetables", level: 2 },

  // Family & people
  { id: "mother", thai: "แม่", roman: "mâae", en: "mother", emoji: "👩", category: "Family", level: 2 },
  { id: "father", thai: "พ่อ", roman: "phâaw", en: "father", emoji: "👨", category: "Family", level: 2 },
  { id: "older_sib", thai: "พี่", roman: "phîi", en: "older sibling", emoji: "🧑", category: "Family", level: 2 },
  { id: "younger_sib", thai: "น้อง", roman: "náawng", en: "younger sibling", emoji: "🧒", category: "Family", level: 2 },
  { id: "friend", thai: "เพื่อน", roman: "phûean", en: "friend", emoji: "👫", category: "Family", level: 2 },

  // Animals
  { id: "dog", thai: "หมา", roman: "mǎa", en: "dog", emoji: "🐶", category: "Animals", level: 2 },
  { id: "cat", thai: "แมว", roman: "maaew", en: "cat", emoji: "🐱", category: "Animals", level: 2 },
  { id: "elephant", thai: "ช้าง", roman: "cháang", en: "elephant", emoji: "🐘", category: "Animals", level: 2 },
  { id: "bird", thai: "นก", roman: "nók", en: "bird", emoji: "🐦", category: "Animals", level: 2 },
  { id: "fish_animal", thai: "ปลา", roman: "bplaa", en: "fish", emoji: "🐟", category: "Animals", level: 2 },

  // ---------- Level 3 — Elementary ----------
  // Market & shopping (combines numbers + food in real life)
  { id: "price", thai: "ราคา", roman: "raa-khaa", en: "price", emoji: "🏷️", category: "Market", level: 3 },
  { id: "howmuch", thai: "เท่าไหร่", roman: "thâo-rài", en: "how much", emoji: "❓", category: "Market", level: 3, polite: "question" },
  { id: "baht", thai: "บาท", roman: "bàat", en: "baht", emoji: "💵", category: "Market", level: 3 },
  { id: "expensive", thai: "แพง", roman: "phaaeng", en: "expensive", emoji: "💸", category: "Market", level: 3 },
  { id: "cheap", thai: "ถูก", roman: "thùuk", en: "cheap", emoji: "🪙", category: "Market", level: 3 },
  { id: "want", thai: "เอา", roman: "ao", en: "to take / want", emoji: "🤲", category: "Market", level: 3 },
  { id: "delicious", thai: "อร่อย", roman: "à-ràwy", en: "delicious", emoji: "😋", category: "Market", level: 3, polite: "statement" },
  { id: "money", thai: "เงิน", roman: "ngoen", en: "money", emoji: "💰", category: "Market", level: 3 },
  ...SHOPPING,

  // Places
  { id: "house", thai: "บ้าน", roman: "bâan", en: "house", emoji: "🏠", category: "Places", level: 3 },
  { id: "school", thai: "โรงเรียน", roman: "roong-rian", en: "school", emoji: "🏫", category: "Places", level: 3 },
  { id: "market", thai: "ตลาด", roman: "dtà-làat", en: "market", emoji: "🏪", category: "Places", level: 3 },
  { id: "hospital", thai: "โรงพยาบาล", roman: "roong-phá-yaa-baan", en: "hospital", emoji: "🏥", category: "Places", level: 3 },
  { id: "restaurant", thai: "ร้านอาหาร", roman: "ráan-aa-hǎan", en: "restaurant", emoji: "🍽️", category: "Places", level: 3 },

  // Transport
  { id: "car", thai: "รถ", roman: "rót", en: "car", emoji: "🚗", category: "Transport", level: 3 },
  { id: "train", thai: "รถไฟ", roman: "rót-fai", en: "train", emoji: "🚆", category: "Transport", level: 3 },
  { id: "airplane", thai: "เครื่องบิน", roman: "khrûeang-bin", en: "airplane", emoji: "✈️", category: "Transport", level: 3 },
  { id: "boat", thai: "เรือ", roman: "ruea", en: "boat", emoji: "⛵", category: "Transport", level: 3 },
  { id: "motorbike", thai: "มอเตอร์ไซค์", roman: "maaw-dtooe-sai", en: "motorbike", emoji: "🏍️", category: "Transport", level: 3 },

  // ---------- Level 4 — Intermediate ----------
  // Feelings
  { id: "happy", thai: "มีความสุข", roman: "mii-khwaam-sùk", en: "happy", emoji: "😊", category: "Feelings", level: 4 },
  { id: "sad", thai: "เศร้า", roman: "sâo", en: "sad", emoji: "😢", category: "Feelings", level: 4 },
  { id: "angry", thai: "โกรธ", roman: "gròot", en: "angry", emoji: "😠", category: "Feelings", level: 4 },
  { id: "tired", thai: "เหนื่อย", roman: "nùeay", en: "tired", emoji: "😫", category: "Feelings", level: 4 },
  { id: "hungry", thai: "หิว", roman: "hǐu", en: "hungry", emoji: "🍽️", category: "Feelings", level: 4 },

  // Verbs
  { id: "eat", thai: "กิน", roman: "gin", en: "to eat", emoji: "🍴", category: "Verbs", level: 4 },
  { id: "drink", thai: "ดื่ม", roman: "dùuem", en: "to drink", emoji: "🥤", category: "Verbs", level: 4 },
  { id: "sleep", thai: "นอน", roman: "naawn", en: "to sleep", emoji: "😴", category: "Verbs", level: 4 },
  { id: "walk", thai: "เดิน", roman: "dooen", en: "to walk", emoji: "🚶", category: "Verbs", level: 4 },
  { id: "run", thai: "วิ่ง", roman: "wîng", en: "to run", emoji: "🏃", category: "Verbs", level: 4 },

  // ---------- Level 5 — Advanced ----------
  { id: "time", thai: "เวลา", roman: "wee-laa", en: "time", emoji: "⏰", category: "Concepts", level: 5 },
  { id: "work", thai: "งาน", roman: "ngaan", en: "work", emoji: "💼", category: "Concepts", level: 5 },
  { id: "love", thai: "ความรัก", roman: "khwaam-rák", en: "love", emoji: "❤️", category: "Concepts", level: 5 },
  { id: "country", thai: "ประเทศ", roman: "bprà-thêet", en: "country", emoji: "🌍", category: "Concepts", level: 5 },
  { id: "language", thai: "ภาษา", roman: "phaa-sǎa", en: "language", emoji: "💬", category: "Concepts", level: 5 },
  { id: "book", thai: "หนังสือ", roman: "nǎng-sǔue", en: "book", emoji: "📚", category: "Concepts", level: 5 },
  { id: "phone", thai: "โทรศัพท์", roman: "thoo-rá-sàp", en: "phone", emoji: "📱", category: "Concepts", level: 5 },

  // ---------- Level 1 — more greetings & politeness ----------
  { id: "polite_m", thai: "ครับ", roman: "khráp", en: "polite ending (masculine)", emoji: "🙂", category: "Greetings", level: 1, usage: "Use after both questions and statements." },
  { id: "polite_f", thai: "ค่ะ", roman: "khâ", en: "polite statement ending (feminine)", emoji: "🙂", category: "Greetings", level: 1, usage: "Falling tone. Compare คะ (khá) in a question." },
  { id: "howareyou", thai: "สบายดีไหม", roman: "sà-baai-dii mǎi", en: "how are you?", emoji: "🙂", category: "Greetings", level: 1, isPhrase: true, polite: "question" },
  { id: "imfine", thai: "สบายดี", roman: "sà-baai-dii", en: "I'm fine", emoji: "😊", category: "Greetings", level: 1, polite: "statement" },

  // ---------- Level 1 — Pronouns ----------
  { id: "i_m", thai: "ผม", roman: "phǒm", en: "I (polite, usually male)", emoji: "👨", category: "Pronouns", level: 1, usage: "Thai speakers often leave out I or you when the context is clear. At a stall you can order without saying who wants the item." },
  { id: "i_f", thai: "ฉัน", roman: "chǎn", en: "I (often female)", emoji: "👩", category: "Pronouns", level: 1, usage: "ฉัน is one option, not a required translation of I. With people they know, some speakers use their own name or nickname instead." },
  { id: "you", thai: "คุณ", roman: "khun", en: "you", emoji: "🫵", category: "Pronouns", level: 1, usage: "คุณ is polite, but repeating it can sound formal. When speaking directly to someone, you can often leave it out." },
  { id: "heshe", thai: "เขา", roman: "khǎo", en: "he / she", emoji: "🧑", category: "Pronouns", level: 1, usage: "In everyday conversation you may hear kháo with a high tone." },
  { id: "we", thai: "เรา", roman: "rao", en: "we / I among friends", emoji: "👥", category: "Pronouns", level: 1, usage: "เรา can refer to a group or just the speaker. Among friends it can mean I instead of ผม or ฉัน. Listen to the context." },

  // ---------- Level 2 — Time ----------
  { id: "today", thai: "วันนี้", roman: "wan-níi", en: "today", emoji: "📅", category: "Time", level: 2 },
  { id: "tomorrow", thai: "พรุ่งนี้", roman: "phrûng-níi", en: "tomorrow", emoji: "⏭️", category: "Time", level: 2 },
  { id: "yesterday", thai: "เมื่อวาน", roman: "mûea-waan", en: "yesterday", emoji: "⏮️", category: "Time", level: 2 },
  { id: "morning", thai: "เช้า", roman: "cháao", en: "morning", emoji: "🌅", category: "Time", level: 2 },
  { id: "afternoon", thai: "บ่าย", roman: "bàai", en: "afternoon", emoji: "🌤️", category: "Time", level: 2 },
  { id: "evening", thai: "เย็น", roman: "yen", en: "evening", emoji: "🌆", category: "Time", level: 2 },
  { id: "night", thai: "กลางคืน", roman: "glaang-khuuen", en: "night", emoji: "🌙", category: "Time", level: 2 },
  { id: "day", thai: "วัน", roman: "wan", en: "day", emoji: "☀️", category: "Time", level: 2 },
  { id: "week", thai: "อาทิตย์", roman: "aa-thít", en: "week", emoji: "🗓️", category: "Time", level: 2 },
  { id: "month", thai: "เดือน", roman: "duean", en: "month", emoji: "📆", category: "Time", level: 2 },
  { id: "year", thai: "ปี", roman: "bpii", en: "year", emoji: "🎉", category: "Time", level: 2 },

  // ---------- Level 2 — Body ----------
  { id: "eye", thai: "ตา", roman: "dtaa", en: "eye", emoji: "👁️", category: "Body", level: 2 },
  { id: "ear", thai: "หู", roman: "hǔu", en: "ear", emoji: "👂", category: "Body", level: 2 },
  { id: "mouth", thai: "ปาก", roman: "bpàak", en: "mouth", emoji: "👄", category: "Body", level: 2 },
  { id: "nose", thai: "จมูก", roman: "jà-mùuk", en: "nose", emoji: "👃", category: "Body", level: 2 },
  { id: "hand", thai: "มือ", roman: "muue", en: "hand", emoji: "✋", category: "Body", level: 2 },
  { id: "foot", thai: "เท้า", roman: "tháao", en: "foot", emoji: "🦶", category: "Body", level: 2 },
  { id: "head", thai: "หัว", roman: "hǔa", en: "head", emoji: "🧠", category: "Body", level: 2 },
  { id: "teeth", thai: "ฟัน", roman: "fan", en: "teeth", emoji: "🦷", category: "Body", level: 2 },
  { id: "heart_body", thai: "หัวใจ", roman: "hǔa-jai", en: "heart", emoji: "❤️", category: "Body", level: 2 },

  // ---------- Level 2 — more food & drink ----------
  { id: "tea", thai: "ชา", roman: "chaa", en: "tea", emoji: "🍵", category: "Food", level: 2 },
  { id: "milk", thai: "นม", roman: "nom", en: "milk", emoji: "🥛", category: "Food", level: 2 },
  { id: "beer", thai: "เบียร์", roman: "bia", en: "beer", emoji: "🍺", category: "Food", level: 2 },
  { id: "ice", thai: "น้ำแข็ง", roman: "nám-khǎeng", en: "ice", emoji: "🧊", category: "Food", level: 2 },

  // ---------- Level 3 — Restaurant ----------
  { id: "menu", thai: "เมนู", roman: "mee-nuu", en: "menu", emoji: "📋", category: "Restaurant", level: 3 },
  { id: "order", thai: "สั่ง", roman: "sàng", en: "to order", emoji: "📝", category: "Restaurant", level: 3 },
  { id: "spicy", thai: "เผ็ด", roman: "phèt", en: "spicy", emoji: "🌶️", category: "Restaurant", level: 3 },
  { id: "notspicy", thai: "ไม่เผ็ด", roman: "mâi phèt", en: "not spicy", emoji: "🚫", category: "Restaurant", level: 3 },
  { id: "hot", thai: "ร้อน", roman: "ráawn", en: "hot", emoji: "🔥", category: "Restaurant", level: 3 },
  { id: "spoon", thai: "ช้อน", roman: "cháawn", en: "spoon", emoji: "🥄", category: "Restaurant", level: 3 },
  { id: "fork", thai: "ส้อม", roman: "sâwm", en: "fork", emoji: "🍴", category: "Restaurant", level: 3 },
  { id: "plate", thai: "จาน", roman: "jaan", en: "plate", emoji: "🍽️", category: "Restaurant", level: 3 },
  { id: "glass", thai: "แก้ว", roman: "gâaew", en: "glass", emoji: "🥛", category: "Restaurant", level: 3 },
  { id: "bill", thai: "เช็กบิล", roman: "chék-bin", en: "ask for the bill", emoji: "🧾", category: "Restaurant", level: 3, usage: "At a restaurant, บิล means the bill. เช็กบิล asks to settle it.", polite: "statement" },

  // ---------- Level 3 — Directions ----------
  { id: "left", thai: "ซ้าย", roman: "sáai", en: "left", emoji: "⬅️", category: "Directions", level: 3 },
  { id: "right", thai: "ขวา", roman: "khwǎa", en: "right", emoji: "➡️", category: "Directions", level: 3 },
  { id: "straight", thai: "ตรงไป", roman: "dtrong-bpai", en: "go straight", emoji: "⬆️", category: "Directions", level: 3 },
  { id: "here", thai: "ที่นี่", roman: "thîi-nîi", en: "here", emoji: "📍", category: "Directions", level: 3 },
  { id: "there", thai: "ที่นั่น", roman: "thîi-nân", en: "there", emoji: "📌", category: "Directions", level: 3 },
  { id: "near", thai: "ใกล้", roman: "glâi", en: "near", emoji: "📏", category: "Directions", level: 3 },
  { id: "far", thai: "ไกล", roman: "glai", en: "far", emoji: "🛣️", category: "Directions", level: 3 },
  { id: "stop", thai: "หยุด", roman: "yùt", en: "stop", emoji: "🛑", category: "Directions", level: 3 },

  // ---------- Level 3 — Counting & classifiers (noun + number + classifier) ----------
  { id: "cls_people", thai: "คน", roman: "khon", en: "classifier: people", emoji: "🧑", category: "Counting", level: 3 },
  { id: "cls_animal", thai: "ตัว", roman: "dtua", en: "classifier: animals", emoji: "🐾", category: "Counting", level: 3 },
  { id: "cls_fruit", thai: "ลูก", roman: "lûuk", en: "classifier: fruit / round things", emoji: "🍎", category: "Counting", level: 3 },
  { id: "cls_sheet", thai: "ใบ", roman: "bai", en: "classifier: cups, sheets, leaves", emoji: "📄", category: "Counting", level: 3 },
  { id: "cls_bottle", thai: "ขวด", roman: "khùat", en: "classifier: bottles", emoji: "🍾", category: "Counting", level: 3 },
  { id: "cls_thing", thai: "อัน", roman: "an", en: "general classifier for objects", emoji: "🔹", category: "Counting", level: 3 },
  { id: "count_water1", thai: "น้ำหนึ่งขวด", roman: "náam nùeng khùat", en: "one bottle of water", emoji: "💧", category: "Counting", level: 3, isPhrase: true },
  { id: "count_beer2", thai: "เบียร์สองขวด", roman: "bia sǎawng khùat", en: "two bottles of beer", emoji: "🍺", category: "Counting", level: 3, isPhrase: true },
  { id: "count_rice1", thai: "ข้าวหนึ่งจาน", roman: "khâao nùeng jaan", en: "one plate of rice", emoji: "🍚", category: "Counting", level: 3, isPhrase: true },
  { id: "count_coffee2", thai: "กาแฟสองแก้ว", roman: "gaa-faae sǎawng gâaew", en: "two cups of coffee", emoji: "☕", category: "Counting", level: 3, isPhrase: true },
  { id: "count_cat3", thai: "แมวสามตัว", roman: "maaew sǎam dtua", en: "three cats", emoji: "🐱", category: "Counting", level: 3, isPhrase: true },

  // ---------- Level 3 — Essential phrases ----------
  { id: "ph_howmuch", thai: "ราคาเท่าไหร่", roman: "raa-khaa thâo-rài", en: "how much is it?", emoji: "💰", category: "Phrases", level: 3, isPhrase: true, polite: "question" },
  { id: "ph_nevermind", thai: "ไม่เป็นไร", roman: "mâi bpen rai", en: "no problem / never mind", emoji: "👌", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  { id: "ph_nounderstand", thai: "ไม่เข้าใจ", roman: "mâi khâo-jai", en: "I don't understand", emoji: "🤷", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  { id: "ph_again", thai: "พูดอีกครั้งได้ไหม", roman: "phûut ìik khráng dâai mǎi", en: "can you say it again?", emoji: "🔁", category: "Phrases", level: 3, isPhrase: true, polite: "question" },
  { id: "ph_toilet", thai: "ห้องน้ำอยู่ที่ไหน", roman: "hâwng-náam yùu thîi-nǎi", en: "where is the toilet?", emoji: "🚻", category: "Phrases", level: 3, isPhrase: true, polite: "question" },
  { id: "ph_takethis", thai: "เอาอันนี้", roman: "ao an-níi", en: "I'll take this one", emoji: "👉", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  { id: "ph_verytasty", thai: "อร่อยมาก", roman: "à-ràwy mâak", en: "really tasty", emoji: "😋", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  { id: "ph_tooexpensive", thai: "แพงไป", roman: "phaaeng bpai", en: "too expensive", emoji: "💸", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  { id: "ph_discount", thai: "ลดได้ไหม", roman: "lót dâai mǎi", en: "can you give a discount?", emoji: "🪙", category: "Phrases", level: 3, isPhrase: true, polite: "question" },
  { id: "ph_littlethai", thai: "พูดไทยได้นิดหน่อย", roman: "phûut thai dâai nít-nàwy", en: "I speak a little Thai", emoji: "🗣️", category: "Phrases", level: 3, isPhrase: true, polite: "statement" },
  // Append to Greetings so existing lesson IDs and assignments stay stable.
  { id: "no_offer", thai: "ไม่เอา", roman: "mâi ao", en: "no, thank you", emoji: "🙅", category: "Greetings", level: 1, isPhrase: true, polite: "statement", usage: "“Would you like a bag?” Decline something you are offered." },
  { id: "no_permission", thai: "ไม่ได้", roman: "mâi dâai", en: "can't / not allowed", emoji: "🚫", category: "Greetings", level: 1, isPhrase: true, polite: "statement", usage: "“Can I park here?” Say this if it is not allowed. It can also mean you cannot do something." },
  { id: "no_stock", thai: "ไม่มี", roman: "mâi mii", en: "don't have / there isn't", emoji: "📦", category: "Greetings", level: 1, isPhrase: true, polite: "statement", usage: "“Do you have any mangoes?” Say this if you have none." },
  { id: "polite_f_question", thai: "คะ", roman: "khá", en: "polite question ending (feminine)", emoji: "❓", category: "Greetings", level: 1, usage: "High tone in a question: สบายดีไหมคะ (How are you?). The reply uses ค่ะ (khâ)." },
];

export const WORD_BY_ID: Record<string, Word> = Object.fromEntries(
  [...WORDS, ...MARKET_REVIEW].map((w) => [w.id, w]),
);
