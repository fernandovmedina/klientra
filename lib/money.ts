// Los montos se manejan siempre en centavos enteros para evitar errores de redondeo.

const formatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export const formatMoney = (cents: number) => formatter.format(cents / 100);

const PLAIN = /^(\d+)(?:[.,](\d{0,2}))?$/;
const GROUPED = /^([1-9]\d{0,2}([.,])\d{3}(?:\2\d{3})*)(?:(?!\2)[.,](\d{0,2}))?$/;

/** Convierte "1500", "1,500.50" o "$1500,5" a centavos; null si no es un monto válido. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[\s$]/g, "");
  const plain = PLAIN.exec(clean);
  const grouped = plain ? null : GROUPED.exec(clean);
  const whole = plain?.[1] ?? grouped?.[1].replace(/[.,]/g, "");
  if (whole === undefined) return null;

  const decimals = (plain ? plain[2] : grouped?.[3]) ?? "";
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}
