export const GIFT_WISHES_MAX_LENGTH = 600;

export function parseGiftWishes(input: FormDataEntryValue | null):
  { ok: true; value: string | null } | { ok: false; error: string } {
  if (typeof input !== "string" || input.includes("\0")) {
    return { ok: false, error: "Введите пожелания обычным текстом." };
  }
  const value = input.replace(/\r\n?/g, "\n").trim();
  if (value.length > GIFT_WISHES_MAX_LENGTH) {
    return { ok: false, error: `Не больше ${GIFT_WISHES_MAX_LENGTH} символов.` };
  }
  return { ok: true, value: value || null };
}
