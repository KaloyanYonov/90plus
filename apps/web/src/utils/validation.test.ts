import { describe, expect, it } from "vitest";
import {
  validateEmail,
  validateUsername,
  validatePassword,
  validateConfirmPassword,
} from "./validation";

describe("registration validation", () => {
  it("validates trimmed email addresses", () => {
    expect(validateEmail("  Kalo@example.com ")).toBe("");
    for (const email of [
      "",
      "kalo",
      "kalo@",
      "kalo@example",
      "k alo@example.com",
    ]) {
      expect(validateEmail(email)).toBe("Enter a valid email address");
    }
  });

  it("enforces the trimmed username length boundaries", () => {
    for (const username of ["abc", "a".repeat(20), "  Kalo "]) {
      expect(validateUsername(username)).toBe("");
    }
    for (const username of ["", "   ", "ab", "a".repeat(21)]) {
      expect(validateUsername(username)).toBe(
        "Username must be 3-20 characters",
      );
    }
  });

  it("validates password length without trimming the password", () => {
    expect(validatePassword("123456")).toBe("");
    expect(validatePassword(" 1234 ")).toBe("");
    expect(validatePassword("12345")).toBe(
      "Password must be at least 6 characters",
    );
    expect(validatePassword("")).toBe("Password must be at least 6 characters");
  });

  it("requires an exact password confirmation match", () => {
    expect(validateConfirmPassword("secret", "secret")).toBe("");
    expect(validateConfirmPassword("Secret", "secret")).toBe(
      "Passwords do not match",
    );
    expect(validateConfirmPassword("secret ", "secret")).toBe(
      "Passwords do not match",
    );
    expect(validateConfirmPassword("", "secret")).toBe(
      "Passwords do not match",
    );
  });
});
