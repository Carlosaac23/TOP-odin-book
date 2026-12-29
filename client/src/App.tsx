import { useEffect } from 'react';
import { Toaster } from 'sonner';

import { AccessCover } from '@/components/auth/access-cover';
import { LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Masthead } from '@/components/layout/masthead';
import { useCurrentUser } from '@/hooks/use-current-user';
import { NavigationProvider, Link } from '@/lib/navigation';
import { useNavigation } from '@/lib/navigation-context';
import HomePage from '@/pages/home-page';
import PeoplePage from '@/pages/people-page';
import ProfilePage from '@/pages/profile-page';
import RequestsPage from '@/pages/requests-page';

function NotFound() {
  return (
    <section className='py-12'>
      <h1 className='text-2xl font-semibold'>Page not found</h1>
      <p className='mt-3 text-muted-foreground'>This page doesn’t exist.</p>
      <Link href='/' className='mt-6 inline-flex min-h-11 items-center underline'>
        Back to Home
      </Link>
    </section>
  );
}
function AppContent() {
  const state = useCurrentUser();
  const { path, navigate } = useNavigation();
  const authPath = path === '/login' || path === '/sign-up';
  const match = /^\/users\/([1-9]\d*)\/?$/.exec(path);
  const userId = match ? Number(match[1]) : null;
  useEffect(() => {
    if (state.status === 'signed-in' && authPath) navigate('/', { replace: true });
  }, [state.status, authPath, navigate]);
  useEffect(() => {
    document.title = `${path === '/people' ? 'People' : path === '/requests' ? 'Requests' : userId ? 'Profile' : path === '/' ? 'Home' : 'Odin Book'} · Odin Book`;
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [path, userId]);
  const validRoute =
    path === '/' ||
    path === '/people' ||
    path === '/requests' ||
    authPath ||
    (userId !== null && Number.isSafeInteger(userId));
  return (
    <>
      <Masthead user={state.status === 'signed-in' ? state.user : undefined} />
      <main
        id='main-content'
        tabIndex={-1}
        className='mx-auto w-full max-w-2xl px-4 py-8 outline-none sm:px-6 sm:py-10'
      >
        {state.status === 'loading' ? (
          <LoadingContent />
        ) : state.status === 'error' ? (
          <QueryError
            error={new Error('Session unavailable')}
            retry={() => window.location.reload()}
          />
        ) : !validRoute ? (
          <NotFound />
        ) : state.status === 'signed-out' ? (
          <AccessCover signUp={path === '/sign-up'} />
        ) : path === '/people' ? (
          <PeoplePage currentUserId={state.user.id} />
        ) : path === '/requests' ? (
          <RequestsPage />
        ) : userId ? (
          <ProfilePage key={userId} userId={userId} currentUser={state.user} />
        ) : (
          <HomePage user={state.user} />
        )}
      </main>
      <Toaster richColors closeButton position='bottom-right' />
    </>
  );
}
export default function App() {
  return (
    <NavigationProvider>
      <AppContent />
    </NavigationProvider>
  );
}
