export function validateEmail(email: string): string {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? ""
    : "Enter a valid email address";
}

export function validateUsername(username: string): string {
  const length = username.trim().length;
  return length >= 3 && length <= 20 ? "" : "Username must be 3-20 characters";
}

export function validatePassword(password: string): string {
  return password.length >= 6 ? "" : "Password must be at least 6 characters";
}

export function validateConfirmPassword(
  confirmPassword: string,
  password: string,
): string {
  return confirmPassword === password ? "" : "Passwords do not match";
}
