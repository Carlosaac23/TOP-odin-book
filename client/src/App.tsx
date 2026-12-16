import { useEffect } from "react";

import { useCurrentUser } from "./hooks/use-current-user.ts";
import HomePage from "./pages/home-page.tsx";
import LoginPage from "./pages/login-page.tsx";

function replacePath(pathname: string) {
  if (window.location.pathname !== pathname) {
    window.history.replaceState(null, "", pathname);
  }
}

export default function App() {
  const state = useCurrentUser();

  useEffect(() => {
    if (state.status === "signed-out") {
      replacePath("/login");
    }

    if (state.status === "signed-in") {
      replacePath("/");
    }
  }, [state.status]);

  if (state.status === "loading") {
    return <p>Loading…</p>;
  }

  if (state.status === "error") {
    return <p>Something went wrong.</p>;
  }

  if (state.status === "signed-out") {
    return <LoginPage />;
  }

  return <HomePage user={state.user} />;
}
