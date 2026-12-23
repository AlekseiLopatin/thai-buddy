import assert from "node:assert/strict";
import test from "node:test";
import { CONSONANTS, TONES, VOWELS } from "../src/data/alphabet";
import { ALL_LESSONS, LESSON_BY_ID } from "../src/data/curriculum";
import { WORDS, WORD_BY_ID } from "../src/data/words";
import { displayThai } from "../src/lib/polite";
import { SENTENCES, renderSentence } from "../src/data/sentences";
import { REVIEW_BUILDERS, blocksFor } from "../src/data/builders";
import { createScenario } from "../src/lib/marketScenario";

test("standard vowel spellings carry through to phrases, tiles and market branches", () => {
  const spellings = [
    [/เหลือ(?!ง)/, "lǔea"], [/เหลือง/, "lǔeang"], [/หรือ/, "rǔue"],
    [/แบบ/, "bàaep"], [/ได้/, "dâai"], [/หน่อย/, "nàwy"], [/แล้ว/, "láaew"],
  ] as const;
  for (const gender of ["male", "female"] as const) {
    const lines = [
      ...Object.values(WORD_BY_ID).map(w => displayThai(w, gender)),
      ...SENTENCES.map(s => renderSentence(s, gender)),
      ...REVIEW_BUILDERS.flatMap(task => [...blocksFor(task, gender), ...(task.extras ?? [])]),
    ];
    for (const [mode, event] of [
      ["Challenge", "stock"], ["Challenge", "quantity"], ["Challenge", "extra"], ["Bargaining", "stock"],
    ] as const) {
      const game = createScenario(gender, mode, undefined, {event, cashOnly:false, discount:true});
      for (const step of game.path([]).steps) {
        lines.push(step.seller, ...step.answers.map(a => a.line));
      }
    }
    for (const [pattern, expected] of spellings) {
      const matches = lines.filter(line => pattern.test(line.thai));
      assert.ok(matches.length, String(pattern));
      for (const {thai, roman} of matches) {
        assert.ok(roman.split(/[- ]/).includes(expected), thai + ": " + roman);
      }
    }
  }
});

test("all vocabulary is reachable and display forms are unambiguous", () => {
  const ids = ALL_LESSONS.flatMap(lesson => lesson.wordIds);
  assert.equal(new Set(WORDS.map(w => w.id)).size, WORDS.length);
  assert.deepEqual(new Set(ids), new Set(WORDS.map(w => w.id)));
  assert.equal(new Set(WORDS.map(w => w.en)).size, WORDS.length);
  for (const gender of ["female", "male"] as const) {
    const forms = WORDS.map(w => displayThai(w, gender));
    assert.equal(new Set(forms.map(f => f.thai)).size, WORDS.length);
    for (const [i, word] of WORDS.entries()) {
      const form = forms[i];
      assert.ok(form.thai.trim() && form.roman.trim() && word.en.trim(), word.id);
      if (!word.polite) {
        assert.deepEqual(form, { thai: word.thai, roman: word.roman });
        continue;
      }
      const [thai, roman] = gender === "male" ? ["ครับ","khráp"]
        : word.polite === "question" ? ["คะ","khá"] : ["ค่ะ","khâ"];
      assert.equal(form.thai, word.thai + thai);
      assert.equal(form.roman, word.roman + " " + roman);
      assert.doesNotMatch(word.thai, /(?:ครับ|คะ|ค่ะ)$/u);
    }
  }
});

test("greetings preserve earlier lessons and teach four distinct negative replies", () => {
  assert.deepEqual(LESSON_BY_ID["greetings-1"].wordIds, ["hello","thanks","yes","no","bye"]);
  assert.deepEqual(LESSON_BY_ID["greetings-2"].wordIds, ["sorry","polite_m","polite_f","howareyou","imfine"]);
  assert.deepEqual(LESSON_BY_ID["greetings-3"].wordIds, ["no_offer","no_permission","no_stock","polite_f_question"]);
  const replies = ["no","no_offer","no_permission","no_stock"].map(id => WORD_BY_ID[id]);
  assert.deepEqual(replies.map(w => w.thai), ["ไม่ใช่","ไม่เอา","ไม่ได้","ไม่มี"]);
  assert.ok(replies.every(w => w.usage && w.polite === "statement"));
  assert.equal(displayThai(WORD_BY_ID.howareyou,"female").thai, "สบายดีไหมคะ");
  assert.equal(displayThai(WORD_BY_ID.imfine,"female").thai, "สบายดีค่ะ");
  assert.equal(displayThai(WORD_BY_ID.howareyou,"male").thai, "สบายดีไหมครับ");
  assert.equal(displayThai(WORD_BY_ID.imfine,"male").thai, "สบายดีครับ");
  assert.equal(WORD_BY_ID.apple.thai, "แอปเปิล");
  assert.equal(WORD_BY_ID.bill.thai, "เช็กบิล");
});

test("letter and tone examples agree with the vocabulary and distinguish length", () => {
  const entries = [...CONSONANTS, ...VOWELS, ...TONES];
  assert.equal(new Set(entries.map(x => x.id)).size, entries.length);
  assert.equal(new Set(CONSONANTS.map(x => x.char)).size, 44);
  assert.equal(new Set(VOWELS.map(x => x.char)).size, VOWELS.length);
  for (const letter of entries) {
    const word = WORDS.find(w => w.thai === letter.exampleThai);
    if (word) assert.equal(letter.exampleRoman, word.roman, letter.exampleThai);
  }
  const vowels = Object.fromEntries(VOWELS.map(v => [v.char, v.exampleThai]));
  assert.deepEqual([vowels["แอะ"],vowels["แอ"],vowels["เอือ"],vowels["อัว"]], ["แกะ","แพ","เสือ","บัว"]);
  assert.equal(CONSONANTS.find(c => c.char === "ส")?.name, "sǎaw sǔea");
  assert.equal(CONSONANTS.find(c => c.char === "ห")?.name, "hǎaw hìip");
  assert.deepEqual(TONES.map(t => t.exampleRoman), ["khaa","khàa","khâa","kháa","khǎa"]);
  assert.equal(WORD_BY_ID.n1.roman, "nùeng");
  assert.equal(WORD_BY_ID.n10000.roman, "mùuen");
});

test("pronunciation uses consistent tone marks and vowel spellings", () => {
  const labels = [...WORDS.map(w => w.roman), ...CONSONANTS.map(c => c.name),
    ...[...CONSONANTS, ...VOWELS, ...TONES].map(l => l.exampleRoman)];
  for (const label of labels) {
    for (const syllable of label.split(/[- ]/)) {
      const decomposed = syllable.normalize("NFD");
      assert.match(decomposed, /^[a-z\u0300\u0301\u0302\u030c]+$/, label);
      assert.ok((decomposed.match(/\p{M}/gu) ?? []).length <= 1, label);
      assert.doesNotMatch(decomposed.replace(/\p{M}/gu, ""), /eu|ern|auy/, label);
    }
  }
});
