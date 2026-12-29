import { Button } from '@/components/ui/button';
import { apiUrl } from '@/lib/api-url';
import { Link } from '@/lib/navigation';

export function AccessCover({ signUp = false }: { signUp?: boolean }) {
  return (
    <section className='mx-auto max-w-md py-12 sm:py-20'>
      <h1 className='text-4xl font-semibold tracking-tight'>
        {signUp ? 'Make yourself at home.' : 'A little closer to your people.'}
      </h1>
      <p className='mt-5 leading-relaxed text-muted-foreground'>
        Share a thought, find a familiar voice, and make room for a good conversation.
      </p>
      <div className='mt-10 space-y-5 border-t pt-8'>
        <h2 className='text-lg font-medium'>{signUp ? 'Join Odin Book' : 'Welcome back'}</h2>
        <Button
          render={<a href={apiUrl('/api/auth/github')} />}
          nativeButton={false}
          className='w-full'
        >
          Continue with GitHub
        </Button>
        <p className='text-sm leading-relaxed text-muted-foreground'>
          Your first sign-in creates your account. We never ask for your GitHub password.
        </p>
        <Link
          className='inline-flex min-h-11 items-center text-sm underline underline-offset-4'
          href={signUp ? '/login' : '/sign-up'}
        >
          {signUp ? 'Already a member? Sign in' : 'New here? Join the community'}
        </Link>
      </div>
    </section>
  );
}
