/**
 * Thai script reference for the Letters tab. Each consonant/vowel pairs the Thai
 * glyph with an English-sound equivalent and an example word, and each tone is
 * taught with the classic minimal set so the sound contrast is clear.
 */

export interface Letter {
  id: string;
  char: string; // the Thai glyph (vowels shown with the ‑อ placeholder carrier)
  name: string; // how the letter is read aloud
  sound: string; // short English-equivalent sound
  hint: string; // fuller "like X in word" explanation
  exampleThai: string;
  exampleRoman: string;
  exampleEn: string;
}

export const CONSONANTS: Letter[] = [
  { id: "c-g", char: "ก", name: "gaaw gài", sound: "g", hint: "Like k in ski, without a puff of air. Not a voiced g.", exampleThai: "ไก่", exampleRoman: "gài", exampleEn: "chicken" },
  { id: "c-kh", char: "ข", name: "khǎaw khài", sound: "kh", hint: "like 'k' in kite", exampleThai: "ไข่", exampleRoman: "khài", exampleEn: "egg" },
  { id: "c-kh2", char: "ค", name: "khaaw khwaai", sound: "kh", hint: "like 'k' in kite", exampleThai: "ควาย", exampleRoman: "khwaai", exampleEn: "buffalo" },
  { id: "c-ng", char: "ง", name: "ngaaw nguu", sound: "ng", hint: "Like ng in sing, even at the start of a word.", exampleThai: "งู", exampleRoman: "nguu", exampleEn: "snake" },
  { id: "c-j", char: "จ", name: "jaaw jaan", sound: "j", hint: "Close to ch, but with less air and no voicing.", exampleThai: "จาน", exampleRoman: "jaan", exampleEn: "plate" },
  { id: "c-ch", char: "ช", name: "chaaw cháang", sound: "ch", hint: "like 'ch' in chair", exampleThai: "ช้าง", exampleRoman: "cháang", exampleEn: "elephant" },
  { id: "c-d", char: "ด", name: "daaw dèk", sound: "d", hint: "like 'd' in dog", exampleThai: "เด็ก", exampleRoman: "dèk", exampleEn: "child" },
  { id: "c-dt", char: "ต", name: "dtaaw dtào", sound: "dt", hint: "like 't' in stop", exampleThai: "เต่า", exampleRoman: "dtào", exampleEn: "turtle" },
  { id: "c-th", char: "ท", name: "thaaw thá-hǎan", sound: "th", hint: "like 't' in top", exampleThai: "ทหาร", exampleRoman: "thá-hǎan", exampleEn: "soldier" },
  { id: "c-n", char: "น", name: "naaw nǔu", sound: "n", hint: "like 'n' in no", exampleThai: "หนู", exampleRoman: "nǔu", exampleEn: "mouse" },
  { id: "c-b", char: "บ", name: "baaw bai-máai", sound: "b", hint: "like 'b' in boy", exampleThai: "ใบไม้", exampleRoman: "bai-máai", exampleEn: "leaf" },
  { id: "c-bp", char: "ป", name: "bpaaw bplaa", sound: "bp", hint: "like 'p' in spin", exampleThai: "ปลา", exampleRoman: "bplaa", exampleEn: "fish" },
  { id: "c-ph", char: "พ", name: "phaaw phaan", sound: "ph", hint: "like 'p' in pan", exampleThai: "พาน", exampleRoman: "phaan", exampleEn: "tray" },
  { id: "c-f", char: "ฟ", name: "faaw fan", sound: "f", hint: "like 'f' in fan", exampleThai: "ฟัน", exampleRoman: "fan", exampleEn: "teeth" },
  { id: "c-m", char: "ม", name: "maaw máa", sound: "m", hint: "like 'm' in man", exampleThai: "ม้า", exampleRoman: "máa", exampleEn: "horse" },
  { id: "c-y", char: "ย", name: "yaaw yák", sound: "y", hint: "like 'y' in yes", exampleThai: "ยักษ์", exampleRoman: "yák", exampleEn: "giant" },
  { id: "c-r", char: "ร", name: "raaw ruea", sound: "r", hint: "Tap or roll the tip of your tongue.", exampleThai: "เรือ", exampleRoman: "ruea", exampleEn: "boat" },
  { id: "c-l", char: "ล", name: "laaw ling", sound: "l", hint: "like 'l' in lion", exampleThai: "ลิง", exampleRoman: "ling", exampleEn: "monkey" },
  { id: "c-w", char: "ว", name: "waaw wǎaen", sound: "w", hint: "like 'w' in way", exampleThai: "แหวน", exampleRoman: "wǎaen", exampleEn: "ring" },
  { id: "c-s", char: "ส", name: "sǎaw sǔea", sound: "s", hint: "like 's' in sun", exampleThai: "เสือ", exampleRoman: "sǔea", exampleEn: "tiger" },
  { id: "c-h", char: "ห", name: "hǎaw hìip", sound: "h", hint: "like 'h' in hat", exampleThai: "หีบ", exampleRoman: "hìip", exampleEn: "box" },
  { id: "c-o", char: "อ", name: "aaw àang", sound: "ʔ / vowel carrier", hint: "Vowel carrier; the catch in the middle of uh-oh.", exampleThai: "อ่าง", exampleRoman: "àang", exampleEn: "basin" },
  // ----- the remaining consonants (less common; some appear mostly in formal/Pali words) -----
  { id: "c-kh3", char: "ฆ", name: "khaaw rá-khang", sound: "kh", hint: "like 'k' in kite", exampleThai: "ระฆัง", exampleRoman: "rá-khang", exampleEn: "bell" },
  { id: "c-ch2", char: "ฉ", name: "chǎaw chìng", sound: "ch", hint: "like 'ch' in chair", exampleThai: "ฉิ่ง", exampleRoman: "chìng", exampleEn: "small cymbals" },
  { id: "c-s2", char: "ซ", name: "saaw sôo", sound: "s", hint: "like 's' in sun", exampleThai: "โซ่", exampleRoman: "sôo", exampleEn: "chain" },
  { id: "c-ch3", char: "ฌ", name: "chaaw chooe", sound: "ch", hint: "like 'ch' in chair (rare)", exampleThai: "เฌอ", exampleRoman: "chooe", exampleEn: "tree" },
  { id: "c-y2", char: "ญ", name: "yaaw yǐng", sound: "y", hint: "like 'y' in yes", exampleThai: "หญิง", exampleRoman: "yǐng", exampleEn: "woman" },
  { id: "c-d2", char: "ฎ", name: "daaw chá-daa", sound: "d", hint: "like 'd' in dog", exampleThai: "ชฎา", exampleRoman: "chá-daa", exampleEn: "headdress" },
  { id: "c-dt2", char: "ฏ", name: "dtaaw bpà-dtàk", sound: "dt", hint: "like 't' in stop", exampleThai: "ปฏัก", exampleRoman: "bpà-dtàk", exampleEn: "goad" },
  { id: "c-th2", char: "ฐ", name: "thǎaw thǎan", sound: "th", hint: "like 't' in top", exampleThai: "ฐาน", exampleRoman: "thǎan", exampleEn: "base" },
  { id: "c-th3", char: "ฑ", name: "thaaw mon-thoo", sound: "th", hint: "like 't' in top (rare)", exampleThai: "มณโฑ", exampleRoman: "mon-thoo", exampleEn: "Montho (name)" },
  { id: "c-th4", char: "ฒ", name: "thaaw phûu-thâo", sound: "th", hint: "like 't' in top", exampleThai: "ผู้เฒ่า", exampleRoman: "phûu-thâo", exampleEn: "elder" },
  { id: "c-n2", char: "ณ", name: "naaw neen", sound: "n", hint: "like 'n' in no", exampleThai: "เณร", exampleRoman: "neen", exampleEn: "novice monk" },
  { id: "c-th5", char: "ถ", name: "thǎaw thǔng", sound: "th", hint: "like 't' in top", exampleThai: "ถุง", exampleRoman: "thǔng", exampleEn: "bag" },
  { id: "c-th6", char: "ธ", name: "thaaw thong", sound: "th", hint: "like 't' in top", exampleThai: "ธง", exampleRoman: "thong", exampleEn: "flag" },
  { id: "c-ph2", char: "ผ", name: "phǎaw phûeng", sound: "ph", hint: "like 'p' in pan", exampleThai: "ผึ้ง", exampleRoman: "phûeng", exampleEn: "bee" },
  { id: "c-f2", char: "ฝ", name: "fǎaw fǎa", sound: "f", hint: "like 'f' in fan", exampleThai: "ฝา", exampleRoman: "fǎa", exampleEn: "lid" },
  { id: "c-ph3", char: "ภ", name: "phaaw sǎm-phao", sound: "ph", hint: "like 'p' in pan", exampleThai: "สำเภา", exampleRoman: "sǎm-phao", exampleEn: "sailing ship" },
  { id: "c-s3", char: "ศ", name: "sǎaw sǎa-laa", sound: "s", hint: "like 's' in sun", exampleThai: "ศาลา", exampleRoman: "sǎa-laa", exampleEn: "pavilion" },
  { id: "c-s4", char: "ษ", name: "sǎaw ruue-sǐi", sound: "s", hint: "like 's' in sun", exampleThai: "ฤๅษี", exampleRoman: "ruue-sǐi", exampleEn: "hermit" },
  { id: "c-l2", char: "ฬ", name: "laaw jù-laa", sound: "l", hint: "like 'l' in lion", exampleThai: "จุฬา", exampleRoman: "jù-laa", exampleEn: "kite" },
  { id: "c-h2", char: "ฮ", name: "haaw nók-hûuk", sound: "h", hint: "like 'h' in hat", exampleThai: "นกฮูก", exampleRoman: "nók-hûuk", exampleEn: "owl" },
  { id: "c-kh-ob1", char: "ฃ", name: "khǎaw khùat", sound: "kh", hint: "Historical letter. Today ขวด starts with ข.", exampleThai: "ขวด", exampleRoman: "khùat", exampleEn: "bottle" },
  { id: "c-kh-ob2", char: "ฅ", name: "khaaw khon", sound: "kh", hint: "Historical letter. Today คน starts with ค.", exampleThai: "คน", exampleRoman: "khon", exampleEn: "person" },
];

export const VOWELS: Letter[] = [
  { id: "v-a", char: "อะ", name: "sà-rà a", sound: "a (short)", hint: "like 'a' in 'ah', cut short", exampleThai: "จะ", exampleRoman: "jà", exampleEn: "will" },
  { id: "v-aa", char: "อา", name: "sà-rà aa", sound: "aa (long)", hint: "like 'a' in father", exampleThai: "มา", exampleRoman: "maa", exampleEn: "come" },
  { id: "v-i", char: "อิ", name: "sà-rà i", sound: "i (short)", hint: "A quick ee, with lips spread.", exampleThai: "กิน", exampleRoman: "gin", exampleEn: "eat" },
  { id: "v-ii", char: "อี", name: "sà-rà ii", sound: "ii (long)", hint: "like 'ee' in see", exampleThai: "ดี", exampleRoman: "dii", exampleEn: "good" },
  { id: "v-u", char: "อุ", name: "sà-rà u", sound: "u (short)", hint: "A quick oo with rounded lips.", exampleThai: "ดุ", exampleRoman: "dù", exampleEn: "fierce" },
  { id: "v-uu", char: "อู", name: "sà-rà uu", sound: "uu (long)", hint: "like 'oo' in food", exampleThai: "หมู", exampleRoman: "mǔu", exampleEn: "pig" },
  { id: "v-e", char: "เอ", name: "sà-rà ee", sound: "ee (long)", hint: "Hold the first part of ay without gliding.", exampleThai: "เท", exampleRoman: "thee", exampleEn: "pour" },
  { id: "v-ae-short", char: "แอะ", name: "sà-rà ae", sound: "ae (short)", hint: "Like a in cat, cut short.", exampleThai: "แกะ", exampleRoman: "gàe", exampleEn: "sheep" },
  { id: "v-ae", char: "แอ", name: "sà-rà aae", sound: "aae (long)", hint: "Hold the vowel in cat.", exampleThai: "แพ", exampleRoman: "phaae", exampleEn: "raft" },
  { id: "v-o", char: "โอ", name: "sà-rà oo", sound: "oo (long)", hint: "Hold the first part of oh without gliding.", exampleThai: "โต", exampleRoman: "dtoo", exampleEn: "big" },
  { id: "v-aw", char: "ออ", name: "sà-rà aaw", sound: "aaw (long)", hint: "like 'aw' in saw", exampleThai: "พอ", exampleRoman: "phaaw", exampleEn: "enough" },
  { id: "v-oe", char: "เออะ", name: "sà-rà oe", sound: "oe (short)", hint: "Short, unrounded uh. The spelling changes before a final consonant.", exampleThai: "เงิน", exampleRoman: "ngoen", exampleEn: "money" },
  { id: "v-ooe", char: "เออ", name: "sà-rà ooe", sound: "ooe (long)", hint: "Hold the vowel in bird without an r sound.", exampleThai: "เดิน", exampleRoman: "dooen", exampleEn: "walk" },
  { id: "v-eu", char: "อึ", name: "sà-rà ue", sound: "ue (short)", hint: "'oo' said with unrounded lips", exampleThai: "ขึ้น", exampleRoman: "khûen", exampleEn: "to go up" },
  { id: "v-euu", char: "อือ", name: "sà-rà uue", sound: "uue (long)", hint: "long unrounded 'oo'", exampleThai: "มือ", exampleRoman: "muue", exampleEn: "hand" },
  { id: "v-ia", char: "เอีย", name: "sà-rà ia", sound: "ia", hint: "Glide from ee to ah in one syllable.", exampleThai: "เสีย", exampleRoman: "sǐa", exampleEn: "spoiled" },
  { id: "v-uea", char: "เอือ", name: "sà-rà uea", sound: "uea", hint: "Start with unrounded oo, then glide to ah.", exampleThai: "เสือ", exampleRoman: "sǔea", exampleEn: "tiger" },
  { id: "v-ua", char: "อัว", name: "sà-rà ua", sound: "ua", hint: "Glide from rounded oo to ah in one syllable.", exampleThai: "บัว", exampleRoman: "bua", exampleEn: "lotus" },
  { id: "v-ai", char: "ไอ", name: "sà-rà ai", sound: "ai", hint: "like 'eye'", exampleThai: "ไป", exampleRoman: "bpai", exampleEn: "to go" },
  { id: "v-ao", char: "เอา", name: "sà-rà ao", sound: "ao", hint: "like 'ow' in 'cow'", exampleThai: "เอา", exampleRoman: "ao", exampleEn: "to want" },
  { id: "v-am", char: "อำ", name: "sà-rà am", sound: "am", hint: "A short ah ending in m.", exampleThai: "ดำ", exampleRoman: "dam", exampleEn: "black" },
];

export interface Tone {
  id: string;
  name: string; // English tone name
  thaiName: string;
  mark: string; // contour description
  exampleThai: string;
  exampleRoman: string;
  exampleEn: string;
}

// Classic five-tone minimal set on the syllable "khaa".
export const TONES: Tone[] = [
  { id: "t-mid", name: "Mid", thaiName: "สามัญ", mark: "start in the middle and stay fairly level", exampleThai: "คา", exampleRoman: "khaa", exampleEn: "to be stuck" },
  { id: "t-low", name: "Low", thaiName: "เอก", mark: "start low and let the pitch drop slightly", exampleThai: "ข่า", exampleRoman: "khàa", exampleEn: "galangal" },
  { id: "t-falling", name: "Falling", thaiName: "โท", mark: "starts high, drops down ↘", exampleThai: "ข้า", exampleRoman: "khâa", exampleEn: "I (old-fashioned) / servant" },
  { id: "t-high", name: "High", thaiName: "ตรี", mark: "high, pushed up ↗", exampleThai: "ค้า", exampleRoman: "kháa", exampleEn: "to trade" },
  { id: "t-rising", name: "Rising", thaiName: "จัตวา", mark: "dips then rises ↘↗", exampleThai: "ขา", exampleRoman: "khǎa", exampleEn: "leg" },
];
