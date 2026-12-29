import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { updateCurrentUser, type CurrentUser } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { currentUserQueryKey } from '@/lib/query-keys';
import {
  bioSchema,
  displayNameSchema,
  firstErrorField,
  INVALID_FORM_MESSAGE,
  profileSchema,
  zodFieldValidator,
} from '@/lib/validation';

export function ProfileForm({ user, onClose }: { user: CurrentUser; onClose: () => void }) {
  const id = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
    setFocus,
  } = useForm({ defaultValues: { displayName: user.displayName, bio: user.bio ?? '' } });
  const save = useApiMutation(
    updateCurrentUser,
    async saved => {
      await queryClient.cancelQueries({ queryKey: currentUserQueryKey });
      queryClient.setQueryData(currentUserQueryKey, saved);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['post-lists'] }),
        queryClient.invalidateQueries({ queryKey: ['comments'] }),
      ]);
      onClose();
    },
    'Profile updated.'
  );
  return (
    <form
      noValidate
      className='mt-6 space-y-4 rounded-xl border p-4'
      onSubmit={handleSubmit(
        values => save.submit(profileSchema.parse(values)).then(() => {}),
        () => {
          const field = firstErrorField(['displayName', 'bio'] as const, errors);
          if (field) setFocus(field);
          toast.error(INVALID_FORM_MESSAGE);
        }
      )}
    >
      <h2 className='font-semibold'>Edit profile</h2>
      <div className='space-y-2'>
        <label htmlFor={`${id}-name`} className='text-sm font-medium'>
          Display name
        </label>
        <Input
          disabled={save.isPending}
          id={`${id}-name`}
          autoFocus
          autoComplete='nickname'
          {...register('displayName', { validate: zodFieldValidator(displayNameSchema) })}
          aria-invalid={!!errors.displayName}
          aria-describedby={errors.displayName ? `${id}-name-error` : undefined}
        />
        {errors.displayName && (
          <p role='alert' id={`${id}-name-error`} className='text-sm text-destructive'>
            {errors.displayName.message}
          </p>
        )}
      </div>
      <div className='space-y-2'>
        <label htmlFor={`${id}-bio`} className='text-sm font-medium'>
          Bio
        </label>
        <Textarea
          disabled={save.isPending}
          id={`${id}-bio`}
          {...register('bio', { validate: zodFieldValidator(bioSchema) })}
          rows={3}
          aria-invalid={!!errors.bio}
          aria-describedby={`${id}-bio-help${errors.bio ? ` ${id}-bio-error` : ''}`}
        />
        <p id={`${id}-bio-help`} className='text-xs text-muted-foreground'>
          Up to 200 characters.
        </p>
        {errors.bio && (
          <p role='alert' id={`${id}-bio-error`} className='text-sm text-destructive'>
            {errors.bio.message}
          </p>
        )}
      </div>
      <p className='text-xs leading-relaxed text-muted-foreground'>
        Your display name may be refreshed from GitHub the next time you sign in.
      </p>
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='ghost' disabled={save.isPending} onClick={onClose}>
          Cancel
        </Button>
        <Button type='submit' disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}
