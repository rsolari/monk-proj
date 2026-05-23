const formatters = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string): Intl.NumberFormat {
  if (!formatters.has(currency)) {
    formatters.set(
      currency,
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
      }),
    );
  }
  return formatters.get(currency)!;
}

export function formatCents(cents: number, currency: string = "usd"): string {
  return getFormatter(currency).format(cents / 100);
}
