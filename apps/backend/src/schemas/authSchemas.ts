import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string("Email is required")
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address")),
  username: z
    .string("Username is required")
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters"),
  password: z
    .string("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

export const loginSchema = registerSchema.pick({ email: true }).extend({
  password: z.string("Password is required").min(1, "Password is required"),
});
