// test/fixtures/param-names/negative.js
const good = new Promise((resolve, reject) => {
  resolve(1);
});

const single = new Promise((resolve) => resolve(1));

function executor(resolve, reject) {
  resolve(1);
}

const reference = new Promise(executor);

const named = new Promise(function executor(resolve, reject) {
  resolve(1);
});
