import type { ReactNode } from "react";

export function InlineError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="text-sm leading-relaxed text-seal">
      {children}
    </p>
  );
}
