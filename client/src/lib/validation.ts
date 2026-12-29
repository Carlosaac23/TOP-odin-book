import { z } from 'zod';

export const postBodySchema = z
  .string()
  .trim()
  .min(1, 'Write something before posting.')
  .max(200, 'Keep this to 200 characters or fewer.');

export const commentBodySchema = z
  .string()
  .trim()
  .min(1, 'Write a comment first.')
  .max(200, 'Keep this to 200 characters or fewer.');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Add a display name.')
  .max(30, 'Keep your display name to 30 characters or fewer.');

export const bioSchema = z.string().trim().max(200, 'Keep your bio to 200 characters or fewer.');

export const profileSchema = z.object({
  displayName: displayNameSchema,
  bio: bioSchema,
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const INVALID_FORM_MESSAGE = 'Check the highlighted fields and try again.';

export function zodFieldValidator(schema: z.ZodString) {
  return (value: unknown) => {
    const result = schema.safeParse(value);

    return result.success ? true : result.error.issues[0]?.message || 'Invalid value.';
  };
}

export function firstErrorField<T extends string>(
  order: readonly T[],
  errors: Partial<Record<T, unknown>>
): T | undefined {
  return order.find(field => Boolean(errors[field]));
}
