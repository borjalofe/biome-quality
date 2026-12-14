// test/fixtures/no-non-null-asserted-nullish-coalescing/negative.ts
export function label(input: string | null): string {
  return input ?? "untitled";
}

export function trimmed(input: string | null): string {
  return input?.trim() ?? "untitled";
}

export function announce(input: string | null): string {
  return input!.trim();
}

export function shout(input: string | null): string {
  return (input ?? "untitled")!.toUpperCase();
}

export function checked(input: string | null): string {
  if (input === null) {
    return "untitled";
  }
  return input!.trim();
}
