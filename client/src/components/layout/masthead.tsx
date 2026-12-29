import type { LucideIcon } from 'lucide-react';

import { BookOpen, Home, Users, Inbox, UserRound, FileText } from 'lucide-react';

import type { CurrentUser } from '@/lib/api';

import { Button } from '@/components/ui/button';
import { useLogout } from '@/hooks/use-logout';
import { Link } from '@/lib/navigation';
import { useNavigation } from '@/lib/navigation-context';

interface Link {
  href: string;
  label: string;
  icon: LucideIcon;
}

export function Masthead({ user }: { user?: CurrentUser }) {
  const { path } = useNavigation();
  const logout = useLogout();
  const links: Link[] = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/people', label: 'People', icon: Users },
    { href: '/requests', label: 'Requests', icon: Inbox },
    { href: `/users/${user?.id}`, label: 'Profile', icon: UserRound },
  ];
  return (
    <header
      className='app-header sticky top-0 z-20 border-b bg-background'
      style={{ viewTransitionName: 'app-header' }}
    >
      <a className='skip-link' href='#main-content'>
        Skip to content
      </a>
      <div className='mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6'>
        <div className='flex w-full items-center justify-between sm:contents'>
          <Link href='/' className='flex min-h-11 items-center gap-2 font-semibold tracking-tight'>
            <BookOpen className='size-5' aria-hidden='true' />
            Odin Book
          </Link>
          {user && (
            <Button
              className='sm:order-2'
              variant='ghost'
              disabled={logout.isPending}
              onClick={() => {
                if (!logout.isPending) logout.mutate();
              }}
            >
              {logout.isPending ? 'Signing out…' : 'Sign out'}
            </Button>
          )}
        </div>
        {user && (
          <nav aria-label='Main navigation' className='flex w-full gap-1 sm:order-0 sm:w-auto'>
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? 'page' : undefined}
                className='flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs whitespace-nowrap text-muted-foreground hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:font-medium aria-[current=page]:text-foreground sm:min-h-11 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm'
              >
                <Icon className='size-4' aria-hidden='true' />
                <span>{label}</span>
              </Link>
            ))}
            <a
              className='flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs whitespace-nowrap text-muted-foreground hover:bg-muted sm:min-h-11 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm'
              href='https://projects-67f402ce.mintlify.site/introduction'
              target='_blank'
              rel='noopener noreferrer'
            >
              <FileText className='size-4' aria-hidden='true' />
              <span>Docs</span>
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
