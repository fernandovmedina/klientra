import { expect, test } from "@playwright/test";
import { formatMoney, parseMoney } from "../lib/money";

const valid: [string, number][] = [
  ["1500", 150000],
  ["1500.5", 150050],
  ["1500,50", 150050],
  ["1500.", 150000],
  ["1,500", 150000],
  ["1,500.50", 150050],
  ["1.500,50", 150050],
  ["$ 1,234,567.89", 123456789],
  ["0.29", 29],
];

for (const [text, cents] of valid) {
  test(`interpreta "${text}"`, () => {
    expect(parseMoney(text)).toBe(cents);
  });
}

for (const text of ["", "abc", "-5", "1.2.3", "1,50,000", "99999999999999999"]) {
  test(`rechaza "${text}"`, () => {
    expect(parseMoney(text)).toBeNull();
  });
}

test("da formato a los centavos", () => {
  expect(formatMoney(100025)).toBe("$1,000.25");
});
