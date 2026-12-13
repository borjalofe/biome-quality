// test/fixtures/no-undefined-assignment/negative.js: every shape that must stay silent.
let empty;
let value = null;
let other = void 0;
let covered = undefined;
var coveredVar = undefined;
let state = 1;

state = 2;
const config = { p: 1 };
config.p = undefined;
const list = [1];
list[0] = undefined;
const { p = undefined } = config;
const enabled = state !== undefined;
const absent = state === undefined;

function optional() {
  return undefined;
}

function greet(name = undefined) {
  return [name, empty, value, other, covered, coveredVar, state, list, p, greet, optional];
}

export { greet };
