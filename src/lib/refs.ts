import { randomInt } from "node:crypto";

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I ambiguity

function code(n: number) {
  let s = "";
  for (let i = 0; i < n; i++) s += ALPHA[randomInt(ALPHA.length)];
  return s;
}

export const ref = {
  tracking: () => `CS${code(10)}`,
  quote: () => `QT-${code(7)}`,
  booking: () => `BK-${code(7)}`,
  invoice: () => `INV-${new Date().getFullYear()}-${code(6)}`,
  inventory: () => `VLT-${code(8)}`,
  reservation: () => `RSV-${code(7)}`,
  access: () => `ACC-${code(7)}`,
  ticket: () => `SUP-${code(7)}`,
  account: () => `C${code(8)}`,
};
