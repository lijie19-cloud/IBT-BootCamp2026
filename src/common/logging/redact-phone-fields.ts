const SENSITIVE_FIELD = /(email|recipient|^to$|phone|telephone|mobile|telebirr|password|refresh.?token|passwordHash|refreshHash)/i;

export function redactPhoneFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactPhoneFields);
  if (value === null || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [
      key,
      SENSITIVE_FIELD.test(key) ? '[REDACTED]' : redactPhoneFields(nestedValue),
    ]),
  );
}
