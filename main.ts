// JSONL object filter (Node.js 22, standard library only).
//
// Reads the single .in file in the input directory and writes, to the
// matching .out file in the output directory, every line that parses
// per RFC 8259 as a single JSON value whose top level is an object.
//
// Byte-exactness rules that drive the implementation:
//   * A line ends at an LF byte (0x0A) and nowhere else. A CR before
//     that LF is a byte of the line and is written back out, followed
//     by one LF. A last line with no LF after it is still a line; a
//     file ending in LF has no extra line after it; an empty file has
//     no lines at all and still produces an (empty) output file.
//   * Kept lines are emitted as their original bytes, never decoded
//     and re-encoded, so spacing, key order, duplicate keys, escapes
//     and raw UTF-8 survive untouched. Decoding happens only to hand
//     a copy of the line to JSON.parse for the validity test.
//   * JSON.parse accepts exactly the RFC 8259 grammar, so it decides
//     malformed numbers, bad escapes, raw control characters in
//     strings, trailing garbage, lone surrogate escapes, and the
//     rest. The only extra question is whether the value it returns
//     is an object (not an array, and not null).

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const LF_BUFFER = Buffer.from([LF]);

// Decide whether one line (its bytes, without the LF that ended it)
// is a single JSON object. The caller keeps the original bytes; this
// only answers yes or no.
function isObjectLine(line: Buffer): boolean {
  // Fast path that cannot change the answer: a JSON object, after the
  // only white space RFC 8259 allows (space, tab, CR; LF cannot occur
  // inside a line), must begin with "{". Anything else -- an array, a
  // string, a number, a literal, a blank line, or a line starting
  // with some other character -- is dropped without parsing. Lines
  // that do begin with "{" still go through JSON.parse in full, so
  // every malformed-object case is judged by the real grammar.
  let i = 0;
  while (i < line.length && (line[i] === 0x20 || line[i] === 0x09 || line[i] === 0x0d)) {
    i++;
  }
  if (i >= line.length || line[i] !== 0x7b) {
    return false;
  }
  let value: unknown;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Filter one whole input file's bytes down to the kept lines, each
// followed by exactly one LF.
function filterBytes(input: Buffer): Buffer {
  const kept: Buffer[] = [];
  let start = 0;
  // Buffer.indexOf scans for the LF byte natively; the slices handed
  // to isObjectLine are views on the original bytes, never copies
  // that could be re-encoded.
  for (;;) {
    const i = input.indexOf(LF, start);
    if (i === -1) {
      break;
    }
    const line = input.subarray(start, i);
    if (isObjectLine(line)) {
      kept.push(line, LF_BUFFER);
    }
    start = i + 1;
  }
  // A trailing segment with no LF after it is a line like any other.
  // When the file ends with LF (or is empty) start == input.length
  // and there is no further line.
  if (start < input.length) {
    const line = input.subarray(start);
    if (isObjectLine(line)) {
      kept.push(line, LF_BUFFER);
    }
  }
  return Buffer.concat(kept);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outputDir, { recursive: true });
  const names = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  for (const name of names) {
    const input = readFileSync(join(inputDir, name));
    const output = filterBytes(input);
    // Always write the answer file, even when it is empty: a test
    // with no answer file fails, an empty answer can pass.
    writeFileSync(join(outputDir, name.slice(0, -".in".length) + ".out"), output);
  }
}

main();
