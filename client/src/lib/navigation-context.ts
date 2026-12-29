import { createContext, useContext } from 'react';

export const NavigationContext = createContext({
  path: '/',
  navigate: (_path: string, _options?: { replace?: boolean }) => {},
});
export const useNavigation = () => useContext(NavigationContext);
