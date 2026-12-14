// test/fixtures/no-non-null-asserted-nullish-coalescing/positive.ts
export function label(input: string | null): string {
  return input! ?? "untitled";
}

export function count(value: number | undefined): number {
  return value! ?? 0;
}

export function settings(config: { port: number } | undefined): { port: number } {
  return config! ?? defaultSettings;
}

export function first(items: string[]): string {
  return items.find((item) => item !== "")! ?? "none";
}

export class Snapshot {
  label: string | null = null;

  render(fallback: string): string {
    return this.label! ?? fallback;
  }
}
