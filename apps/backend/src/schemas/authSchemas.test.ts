import { describe, expect, it } from "vitest";
import { registerSchema } from "./authSchemas.js";

const valid = {
  email: "kalo@example.com",
  username: "kalo",
  password: "password",
};

describe("registerSchema", () => {
  it("accepts valid input", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("trims and lowercases the email and trims the username", () => {
    const result = registerSchema.parse({
      ...valid,
      email: "  Kalo@Example.COM ",
      username: "  kalo ",
    });
    expect(result.email).toBe("kalo@example.com");
    expect(result.username).toBe("kalo");
  });

  it("rejects an invalid email", () => {
    expect(registerSchema.safeParse({ ...valid, email: "nope" }).success).toBe(
      false,
    );
    expect(registerSchema.safeParse({ ...valid, email: "a@b" }).success).toBe(
      false,
    );
  });

  it("rejects a username that is too short or too long", () => {
    expect(registerSchema.safeParse({ ...valid, username: "ab" }).success).toBe(
      false,
    );
    expect(
      registerSchema.safeParse({ ...valid, username: "a".repeat(50) }).success,
    ).toBe(false);
  });

  it("rejects a password shorter than 6 characters", () => {
    expect(
      registerSchema.safeParse({ ...valid, password: "12345" }).success,
    ).toBe(false);
  });

  it("rejects missing fields and a missing body", () => {
    expect(registerSchema.safeParse({}).success).toBe(false);
    expect(registerSchema.safeParse(undefined).success).toBe(false);
  });

  it("reports the message of the first failing field", () => {
    const result = registerSchema.safeParse({ ...valid, password: "123" });
    expect(result.error?.issues[0]?.message).toBe(
      "Password must be at least 6 characters",
    );
  });
});
