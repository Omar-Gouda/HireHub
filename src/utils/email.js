import { DOMAIN } from "./constants";

function normalizeName(fullName) {
  const sanitized = fullName
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s]/g, "")
    .replace(/\s+/g, " ");

  if (!sanitized) return "user";

  const parts = sanitized.split(" ");
  if (parts.length === 1) return parts[0];
  return `${parts[0]}.${parts[parts.length - 1]}`;
}

export function generateUniqueEmail(fullName, existingEmails = []) {
  const base = normalizeName(fullName);
  const normalizedExisting = new Set(existingEmails.map((email) => email.toLowerCase()));

  let candidate = `${base}@${DOMAIN}`;
  if (!normalizedExisting.has(candidate)) return candidate;

  let suffix = 2;
  while (normalizedExisting.has(`${base}${suffix}@${DOMAIN}`)) {
    suffix += 1;
  }
  return `${base}${suffix}@${DOMAIN}`;
}

export function isEmailUnique(email, existingEmails = [], currentEmail = "") {
  const lowered = email.toLowerCase();
  return !existingEmails
    .filter((item) => item.toLowerCase() !== currentEmail.toLowerCase())
    .some((item) => item.toLowerCase() === lowered);
}
