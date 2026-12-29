import {
  startTransition,
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { NavigationContext, useNavigation } from './navigation-context';

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => startTransition(() => setPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback((next: string, options?: { replace?: boolean }) => {
    if (next === window.location.pathname) return;
    if (options?.replace) window.history.replaceState(null, '', next);
    else window.history.pushState(null, '', next);
    startTransition(() => setPath(next));
  }, []);
  return <NavigationContext value={{ path, navigate }}>{children}</NavigationContext>;
}

export function Link({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }) {
  const { navigate } = useNavigation();
  return (
    <a
      {...props}
      href={href}
      onClick={event => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          props.target ||
          props.download
        )
          return;
        event.preventDefault();
        navigate(href);
      }}
    />
  );
}
