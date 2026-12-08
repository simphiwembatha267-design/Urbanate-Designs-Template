import { expect, test } from "bun:test";
import { categories, products } from "./products.ts";

test("the catalog exposes the requested apparel blank categories", () => {
  expect(categories).toEqual(["T-Shirts", "Vests", "Hoodies", "Jackets", "Trousers", "Beanies"]);
});

test("each requested apparel blank category has a product", () => {
  for (const category of categories) {
    expect(products.some((product) => product.category === category)).toBe(true);
  }
});