# First to pass: JSONL object filter in Node 22

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/Richat1801/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7-entry/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/Richat1801/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7-entry/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

A Node.js 22 program (standard library only) that filters JSON Lines,
keeping only the lines that are JSON objects. It reads the single
`.in` file in the input directory (`MAKEFUN_INPUT_DIR`, default
`/input`) and writes the kept lines to the matching `.out` file in
the output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`),
always creating that file even when nothing passes.

## How it decides

- **Lines end at LF and nowhere else.** The input is handled as raw
  bytes and split on the `0x0A` byte, so a CR before an LF stays part
  of its line and is written back out before the LF; a last line
  with no LF after it is still a line; an empty file has no lines.
- **Kept lines are byte-identical to the input.** Slices of the
  original buffer are written unchanged, each followed by one LF —
  spacing, key order, duplicate keys, escapes and raw UTF-8 are
  never reformatted or re-encoded.
- **RFC 8259 decides validity.** A line whose first non-white-space
  byte is not `{` cannot be an object and is dropped at once; every
  other line is handed to `JSON.parse`, which accepts exactly the
  RFC grammar (bad numbers, bad escapes, raw control characters in
  strings and trailing garbage all fail; lone surrogate escapes and
  huge exponents pass), and the parsed value must be an object —
  not an array, not `null`.

No randomness, no clock, no network: two runs write identical bytes,
and a 20 MB input is filtered well inside the time limits.
