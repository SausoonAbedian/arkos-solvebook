import { expect, test } from "vitest";
import { toTex } from "../math/tex";
import { empty, press, type Calc } from "./calculator";

const after = (keys: string) => keys.split(" ").reduce<Calc>((c, k) => press(c, k), empty);
const shown = (keys: string) => toTex(after(keys).say);

test("the calculator goes on from a result, like a real one", () => {
  expect(shown("2 + 3 =")).toBe("5");
  expect(shown("2 + 3 = × 2 =")).toBe("10");
  expect(shown("5 − 8 = × 2 =")).toBe("-6");
  // a digit after a result begins anew
  expect(shown("2 + 3 = 7 + 1 =")).toBe("8");
  expect(shown("sin 3 0 =")).toBe("0.5");
  expect(shown("1 ÷ 3 = × 3 =")).toBe("1");
});
test("a wrong digit can be taken out, and what is no calculation says so", () => {
  expect(shown("1 2 ⌫ 3 + 1 =")).toBe("14");
  expect(shown("2 + =")).toBe("?");
  expect(shown("2 + = ⌫ + 4 =")).toBe("6");
  expect(shown("1 ÷ 0 =")).toBe("?");
  expect(after("2 + 3 = C")).toEqual(empty);
  expect(after("⌫")).toEqual(empty);
});
test("very large and very small results are written with a power of ten", () => {
  expect(shown("9 9 9 9 9 9 9 9 9 × 9 9 9 9 9 9 9 9 9 = × 1 0 0 0 0 =")).toBe("1\\cdot 10^{22}");
  expect(shown("1 ÷ 8 0 0 0 0 0 0 0 0 0 0 0 =")).toBe("1.25\\cdot 10^{-12}");
  expect(shown("1 ÷ 8 0 0 0 0 0 =")).toBe("0.00000125");
  expect(shown("1 2 3 4 5 6 7 8 9 × 1 0 0 0 =")).toBe("123456789000");
});
