// Case 1: a full URL is parsed as a query string and percent-encoded.
export function pageParams() {
  return new URLSearchParams("https://example.com/?page=2");
}

// Case 2: the same defect through a template literal with no substitution.
export function apiParams() {
  return new URLSearchParams(`http://api.local/v1?limit=10`);
}

// Case 3: the URL string reaches a binding before it is read back.
export function sortParams() {
  const params = new URLSearchParams("https://shop.example/items?sort=asc");
  return params.get("sort");
}

// Case 4: a non-http scheme is parsed the same way.
export function feedParams() {
  return new URLSearchParams("ws://feed.example/socket?token=abc");
}

// Case 5: the call inside a method body, read immediately.
export class Search {
  query() {
    return new URLSearchParams("https://example.com/search?q=kit").get("q");
  }
}
