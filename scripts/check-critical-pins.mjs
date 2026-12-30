#!/usr/bin/env node
// Critical-pin guard for MoneroSouk.
// Usage: node scripts/check-critical-pins.mjs [--json]
// Exits 0 only when every pinned string is present in active (uncommented) code.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

function hasActivePin(source, needle) {
  let inBlock = false;
  for (const rawLine of source.split(/\r?\n/)) {
    let line = rawLine;
    while (true) {
      if (inBlock) {
        const end = line.indexOf("*/");
        if (end === -1) {
          line = "";
          break;
        }
        line = line.slice(end + 2);
        inBlock = false;
      } else {
        const lineComment = line.search(/(?<!:)\/\//);
        const blockStart = line.indexOf("/*");
        if (blockStart !== -1 && (lineComment === -1 || blockStart < lineComment)) {
          const end = line.indexOf("*/", blockStart + 2);
          if (end === -1) {
            line = line.slice(0, blockStart);
            inBlock = true;
            break;
          }
          line = line.slice(0, blockStart) + " " + line.slice(end + 2);
        } else {
          if (lineComment !== -1) line = line.slice(0, lineComment);
          break;
        }
      }
    }
    if (line.includes(needle)) return true;
  }
  return false;
}

const here = fileURLToPath(new URL("..", import.meta.url));
const rootArg = process.argv.indexOf("--root");
const root = rootArg >= 0 && process.argv[rootArg + 1]
  ? resolve(process.argv[rootArg + 1])
  : resolve(here);
const pinsArg = process.argv.indexOf("--pins");
const pinsPath = pinsArg >= 0 && process.argv[pinsArg + 1]
  ? resolve(process.argv[pinsArg + 1])
  : resolve(root, "critical-pins.json");

const baseRefArg = process.argv.indexOf("--base-ref");
const baseRef = baseRefArg >= 0 && process.argv[baseRefArg + 1] ? String(process.argv[baseRefArg + 1]).trim() : "";
const failures = [];
let pinsRaw = readFileSync(pinsPath, "utf8");

if (baseRef) {
  try {
    execFileSync("git", ["rev-parse", "--verify", `${baseRef}^{commit}`], { cwd: root, stdio: "pipe" });
  } catch (err) {
    failures.push({ label: "critical-pins-base-ref", file: "critical-pins.json", reason: `invalid base ref: ${baseRef}` });
  }
  if (!failures.length) {
    let baseHasPins = false;
    try {
      execFileSync("git", ["cat-file", "-e", `${baseRef}:critical-pins.json`], { cwd: root, stdio: "pipe" });
      baseHasPins = true;
    } catch (_) {}
    if (baseHasPins) {
      const basePinsRaw = execFileSync("git", ["show", `${baseRef}:critical-pins.json`], { cwd: root, encoding: "utf8" });
      if (pinsRaw !== basePinsRaw) {
        failures.push({
          label: "critical-pins-immutable",
          file: "critical-pins.json",
          reason: `critical-pins.json differs from ${baseRef}`
        });
      }
      pinsRaw = basePinsRaw;
    }
  }
}

const pins = JSON.parse(pinsRaw);

for (const pin of pins.pins || []) {
  const target = resolve(root, pin.file);
  let text;
  try {
    text = readFileSync(target, "utf8");
  } catch (err) {
    failures.push({ ...pin, reason: `unreadable: ${err.code || err.message}` });
    continue;
  }
  if (!hasActivePin(text, pin.contains)) {
    failures.push({ ...pin, reason: "missing active pinned text" });
  }
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ ok: failures.length === 0, checked: (pins.pins || []).length, failures }, null, 2));
} else if (failures.length) {
  console.error(`CRITICAL_PIN_FAIL: ${failures.length} of ${(pins.pins || []).length} pins failed`);
  for (const f of failures) console.error(`- ${f.label} (${f.file}): ${f.reason}`);
} else {
  console.log(`CRITICAL_PIN_OK: ${(pins.pins || []).length} pins`);
}

process.exit(failures.length ? 1 : 0);
