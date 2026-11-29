// Emails are compared in lower case, so "Maya@Mail.com" and "maya@mail.com" are one account.
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
