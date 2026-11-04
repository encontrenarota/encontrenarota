import { describe, expect, it } from "vitest";
import { passwordError } from "@/lib/password";

describe("password policy", () => {
  it("rejects under 8 chars", () => expect(passwordError("Ab#1234")).not.toBeNull());
  it("requires uppercase", () => expect(passwordError("abcdef#gh")).not.toBeNull());
  it("requires lowercase", () => expect(passwordError("ABCDEF#GH")).not.toBeNull());
  it("requires special char", () => expect(passwordError("Abcdefgh1")).not.toBeNull());
  it("accepts valid password", () => expect(passwordError("Abcdefg#")).toBeNull());
});
