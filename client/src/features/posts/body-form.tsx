import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  commentBodySchema,
  INVALID_FORM_MESSAGE,
  postBodySchema,
  zodFieldValidator,
} from '@/lib/validation';

export function BodyForm({
  label,
  action,
  initialBody = '',
  pending,
  onSave,
  onCancel,
  comment = false,
}: {
  label: string;
  action: string;
  initialBody?: string;
  pending: boolean;
  onSave: (body: string) => Promise<boolean>;
  onCancel?: () => void;
  comment?: boolean;
}) {
  const id = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setFocus,
    reset,
  } = useForm({ defaultValues: { body: initialBody } });
  const [count, setCount] = useState(initialBody.trim().length);
  const schema = comment ? commentBodySchema : postBodySchema;
  return (
    <form
      noValidate
      className='space-y-3'
      onSubmit={handleSubmit(
        async ({ body }) => {
          if (pending || isSubmitting) return;
          if (await onSave(schema.parse(body))) {
            reset({ body: '' });
            setCount(0);
          }
        },
        () => {
          setFocus('body');
          toast.error(INVALID_FORM_MESSAGE);
        }
      )}
    >
      <label className='block text-sm font-medium' htmlFor={id}>
        {label}
      </label>
      <Textarea
        disabled={pending || isSubmitting}
        autoFocus={!!onCancel}
        id={id}
        {...register('body', {
          validate: zodFieldValidator(schema),
          onChange: event => setCount(event.target.value.trim().length),
        })}
        rows={3}
        aria-invalid={!!errors.body}
        aria-describedby={`${id}-count${errors.body ? ` ${id}-error` : ''}`}
        placeholder={comment ? 'Add to the conversation…' : 'What’s on your mind?'}
      />
      {errors.body && (
        <p id={`${id}-error`} role='alert' className='text-sm text-destructive'>
          {errors.body.message}
        </p>
      )}
      <div className='flex items-center justify-between gap-3'>
        <span
          id={`${id}-count`}
          className={`text-xs ${count > 200 ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {count}/200
        </span>
        <div className='flex gap-2'>
          {onCancel && (
            <Button
              type='button'
              variant='ghost'
              onClick={onCancel}
              disabled={pending || isSubmitting}
            >
              Cancel
            </Button>
          )}
          <Button type='submit' disabled={pending || isSubmitting}>
            {pending || isSubmitting ? 'Saving…' : action}
          </Button>
        </div>
      </div>
    </form>
  );
}
