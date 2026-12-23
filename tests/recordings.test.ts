import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import recordings from "../src/lib/recordings.json";
import overrides from "../src/lib/recording-overrides.json";
import { WORD_BY_ID } from "../src/data/words";
import { CONSONANTS, VOWELS } from "../src/data/alphabet";
import { SHORT_TWENTIES } from "../src/data/market";
import { SENTENCES, renderSentence } from "../src/data/sentences";
import { REVIEW_BUILDERS, blocksFor } from "../src/data/builders";
import { PRACTICE_TONES } from "../src/lib/letter-quiz";
import { displayThai } from "../src/lib/polite";
import { marketMission, variants } from "../src/lib/conversation";

const files = new Map(Object.entries(recordings));
function covered(text: string) {
  assert.ok(files.has(text.trim()), "Missing MP3: " + text);
}

test("silence edits preserve the 26 D1.4 voice and take selections", () => {
  const selections = createHash("sha256");
  for (const [text, take] of Object.entries(overrides).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    covered(text);
    const source = "sourceSha256" in take ? take.sourceSha256 : take.sha256;
    selections.update(JSON.stringify([text, take.voice, source]));
  }
  // Fingerprint of the approved source takes, independent of later trims.
  assert.equal(selections.digest("hex"), "1e203dd5c02cd14b33d1dca6f09f7ef39838cf6fcbae1b2f1b25a18cf6a30e7b");
});

test("optimized clips use content URLs and untouched clips retain their C2 paths", () => {
  const approved = new Map(Object.entries(overrides));
  const paths = new Set(files.values());
  assert.equal(paths.size, files.size);
  assert.deepEqual(paths, new Set(readdirSync("public/audio").map(name => "/audio/" + name)));
  for (const [text, file] of files) {
    const data = readFileSync("public" + file);
    assert.ok(data.length > 0, text);
    const digest = createHash("sha256").update(data).digest("hex");
    const contentPath = "/audio/" + digest.slice(0,20) + ".mp3";
    const take = approved.get(text);
    if (take) {
      assert.equal(file, contentPath, text);
      assert.equal(digest, take.sha256, text);
      if (text.endsWith("ค่ะ") || text.endsWith("คะ"))
        assert.notEqual(take.voice, "th-TH-Chirp3-HD-Charon", text);
      continue;
    }
    if (file === contentPath) continue;
    const voice = text.endsWith("ครับ") || text === "ผม" ? "Charon" : "Zephyr";
    const id = createHash("sha256").update("th-TH-Chirp3-HD-" + voice + ":" + text).digest("hex").slice(0,20);
    assert.equal(file, "/audio/" + id + ".mp3", text);
  }
});

test("both polite forms, letter examples, prices, builders and dialogues have audio", () => {
  for (const example of [...CONSONANTS, ...VOWELS, ...PRACTICE_TONES]) covered(example.exampleThai);
  for (const gender of ["female", "male"] as const) {
    for (const word of Object.values(WORD_BY_ID)) {
      covered(displayThai(word,gender).thai);
      if (word.category === "Prices" && word.id !== "n0")
        covered((SHORT_TWENTIES[word.id]?.speech ?? word.thai) + "บาท");
    }
    for (const item of SENTENCES) covered(renderSentence(item,gender).thai);
    for (const task of REVIEW_BUILDERS) {
      const blocks = blocksFor(task,gender);
      for (const block of [...blocks, ...(task.extras ?? [])]) covered(block.thai);
      covered(blocks.map(b => b.thai).join(""));
      for (const order of task.alternatives ?? [])
        covered([...order, blocks.length - 1].map(i => blocks[i].thai).join(""));
    }
    for (const variant of variants) {
      const m = marketMission(gender,variant);
      covered(m.repeat.thai);
      for (const line of [...m.vendorLines("yes"), ...m.vendorLines("no"), ...Object.values(m.replies)])
        covered(line.thai);
      const short = SHORT_TWENTIES["n" + variant.total];
      if (short) covered(short.speech + "บาท" + (variant.vendor === "male" ? "ครับ" : "ค่ะ"));
    }
  }
});
