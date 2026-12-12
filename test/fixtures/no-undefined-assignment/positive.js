// test/fixtures/no-undefined-assignment/positive.js: the three shapes no built-in reports.
let cache = 1;
let flag = false;

function reset() {
  cache = undefined;
}

const a = 1, b = undefined;

flag ||= undefined;

export { reset, a, b, flag };
