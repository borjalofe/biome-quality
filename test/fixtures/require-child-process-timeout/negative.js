// test/fixtures/require-child-process-timeout/negative.js
import { exec, execFile, spawn, spawnSync } from "node:child_process";

export function run(command) {
  return exec(command, { timeout: 5000 }, (error, stdout) => report(error, stdout));
}

export function runFile(file, args) {
  return execFile(file, args, { timeout: 2000 }, (error, stdout) => report(error, stdout));
}

export function start(binary, args, controller) {
  return spawn(binary, args, { signal: controller.signal });
}

export function settings(command) {
  return exec(command, { timeout: 1000 });
}

export function version(binary) {
  return spawnSync(binary, ["-v"]);
}
