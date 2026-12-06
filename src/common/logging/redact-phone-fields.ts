const PHONE_FIELD = /(phone|telephone|mobile|telebirr)/i;

export function redactPhoneFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactPhoneFields);
  if (value === null || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [
      key,
      PHONE_FIELD.test(key) ? '[REDACTED]' : redactPhoneFields(nestedValue),
    ]),
  );
}
