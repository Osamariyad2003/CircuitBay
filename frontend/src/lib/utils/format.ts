export function formatJod(amount: number): string {
  return `${amount.toFixed(3)} JOD`;
}

export function buildWhatsAppUrl(
  phone: string,
  productName: string,
  sku: string,
): string {
  const message = encodeURIComponent(
    `Hi, I'm interested in ${productName} (SKU: ${sku}). Is it available?`,
  );
  return `https://wa.me/${phone}?text=${message}`;
}

export function cn(
  ...classes: (string | undefined | null | false)[]
): string {
  return classes.filter(Boolean).join(" ");
}
