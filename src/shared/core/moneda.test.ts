import { describe, expect, it } from "vitest";
import { formatearMxn } from "./moneda";

describe("shared/core/moneda", () => {
  it("formatea importes en pesos mexicanos con dos decimales", () => {
    expect(formatearMxn(0)).toBe("$0.00");
    expect(formatearMxn(4500)).toBe("$4,500.00");
    expect(formatearMxn(1234.5)).toBe("$1,234.50");
  });
});
