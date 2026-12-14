// A query string with no scheme is the correct argument.
export function paged() {
  return new URLSearchParams("page=2&sort=asc");
}

// An empty string has nothing to parse.
export function empty() {
  return new URLSearchParams("");
}

// The record form never goes through string parsing.
export function record() {
  return new URLSearchParams({ page: "2", sort: "asc" });
}

// A binding that holds a search string is outside this syntactic shape.
export function forwarded(search) {
  return new URLSearchParams(search);
}

// A location query string is already a query string.
export function current() {
  return new URLSearchParams(window.location.search);
}

// A URL is constructed, not handed to the search params parser.
export function base() {
  return new URL("https://example.com/?page=2");
}
