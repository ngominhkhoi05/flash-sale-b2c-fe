import { describe, it, expect } from "vitest";
import { metadata } from "./page";

describe("store page metadata", () => {
  it("does not claim every shop is official (tier comes from the API)", () => {
    expect(String(metadata.title)).not.toMatch(/chính hãng/i);
  });
});
