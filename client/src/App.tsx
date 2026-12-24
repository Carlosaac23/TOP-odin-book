import { useEffect } from 'react';

import { InlineError } from '@/components/feedback/inline-error';
import { LoadingRule } from '@/components/feedback/loading-rule';
import { Masthead } from '@/components/layout/masthead';
import { PageFrame } from '@/components/layout/page-frame';
import { Button } from '@/components/ui/button';

import { useCurrentUser } from './hooks/use-current-user.ts';
import HomePage from './pages/home-page.tsx';
import LoginPage from './pages/login-page.tsx';
import SignUpPage from './pages/sign-up-page';

function replacePath(pathname: string) {
  if (window.location.pathname !== pathname) {
    window.history.replaceState(null, '', pathname);
  }
}

export default function App() {
  const state = useCurrentUser();

  useEffect(() => {
    if (state.status === 'signed-out') {
      if (window.location.pathname !== '/sign-up') replacePath('/login');
    }

    if (state.status === 'signed-in') {
      replacePath('/');
    }
  }, [state.status]);

  if (state.status === 'loading') {
    return <LoadingRule />;
  }

  if (state.status === 'error') {
    return (
      <PageFrame>
        <Masthead />
        <main id='main-content' tabIndex={-1} className='max-w-xl py-16'>
          <h1 className='mb-5 text-3xl font-medium tracking-tight'>A page out of place.</h1>
          <InlineError>
            We couldn't open your session. Check the connection and try again.
          </InlineError>
          <Button className='mt-6' onClick={() => window.location.reload()}>
            Try again
          </Button>
        </main>
      </PageFrame>
    );
  }

  if (state.status === 'signed-out') {
    return window.location.pathname === '/sign-up' ? <SignUpPage /> : <LoginPage />;
  }

  return <HomePage user={state.user} />;
}
