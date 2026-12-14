// test/fixtures/require-child-process-timeout/positive.js
import { exec, execFile, spawn } from "node:child_process";

export function run(command) {
  return exec(command, (error, stdout) => report(error, stdout));
}

export function runFile(file, args) {
  return execFile(file, args, (error, stdout) => report(error, stdout));
}

export function start(binary, args) {
  const child = spawn(binary, args);
  child.on("exit", () => {});
  return child;
}

export function startShell(line) {
  return spawn(line, { shell: true });
}
