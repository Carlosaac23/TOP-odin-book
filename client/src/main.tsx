import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./index.css";

import App from "./App.tsx";
import { queryClient } from "./lib/query-client.ts";
import { ClerkProvider } from "@clerk/react";
// import { AuthProvider } from "./features/auth/clerk-auth";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* <AuthProvider> */}
    <ClerkProvider>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ClerkProvider>
    {/* </AuthProvider> */}
  </StrictMode>,
);
