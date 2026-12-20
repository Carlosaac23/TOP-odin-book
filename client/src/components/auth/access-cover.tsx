import { Masthead } from "@/components/layout/masthead";
import { PageFrame } from "@/components/layout/page-frame";
import { Button } from "@/components/ui/button";
import { ClerkAccess } from "@/features/auth/clerk-auth";
import { clerkConfigured } from "@/features/auth/auth-config";

import { Show, SignInButton, UserButton } from "@clerk/react";

export function AccessCover({ signUp = false }: { signUp?: boolean }) {
  return (
    // <PageFrame>
    //   <Masthead />
    //   <main
    //     id="main-content"
    //     tabIndex={-1}
    //     className="grid gap-12 py-12 md:grid-cols-[1fr_1fr] md:gap-16 md:py-20 xl:gap-28"
    //   >
    //     <div className="min-w-0">
    //       <p className="eyebrow mb-6 text-olive">For the things worth sharing</p>
    //       <h1 className="display-title max-w-[11ch]">
    //         {signUp ? "Every voice adds a page." : "A quieter place to keep in touch."}
    //       </h1>
    //       <p className="reading-copy mt-7 max-w-md text-ink-soft">
    //         An open notebook for your people. Share a thought, find a familiar voice, and make a
    //         little room for a good conversation.
    //       </p>
    //       <div className="mt-10 max-w-sm border-t pt-5 md:mt-16">
    //         <p className="eyebrow mb-3 text-ink-soft">The idea is simple</p>
    //         <p className="text-sm leading-relaxed">
    //           People, not an audience. Entries, not noise.
    //           <br />A community written one page at a time.
    //         </p>
    //       </div>
    //     </div>
    //     <div className="min-w-0 self-center border-t pt-8 md:border-t-0 md:border-l md:pl-10 xl:pl-16">
    //       <p className="folio mb-6 text-xs text-ink-soft">
    //         01 <span aria-hidden="true">/</span> {signUp ? "A new beginning" : "Come on in"}
    //       </p>
    //       <h2 className="mb-3 text-2xl font-medium tracking-tight">
    //         {signUp ? "Your place at the table." : "Welcome to the almanac."}
    //       </h2>
    //       <p className="mb-7 text-sm leading-relaxed text-ink-soft">
    //         {signUp
    //           ? "An account is created on your first GitHub sign-in. Your words can follow when you’re ready."
    //           : "Sign in with GitHub. A familiar face is all you need to begin."}
    //       </p>
    //       <ClerkAccess signUp={signUp} />
    //       <Button
    //         render={<a href="/api/auth/github" />}
    //         nativeButton={false}
    //         className="w-full justify-between px-5"
    //       >
    //         {clerkConfigured ? "Continue with existing GitHub account" : "Continue with GitHub"}
    //         <span aria-hidden="true">↗</span>
    //       </Button>
    //       <p className="mt-4 text-xs leading-relaxed text-ink-soft">
    //         We use GitHub to recognise you. We never ask for your password or access to your
    //         repositories.
    //       </p>
    //       <p className="mt-8 border-t pt-5 text-sm text-ink-soft">
    //         {signUp ? "Already a reader? " : "Opening the book for the first time? "}
    //         <a
    //           className="text-link inline-flex min-h-11 items-center font-medium text-olive underline underline-offset-4"
    //           href={signUp ? "/login" : "/sign-up"}
    //         >
    //           {signUp ? "Sign in" : "Join the community"}
    //         </a>
    //       </p>
    //     </div>
    //   </main>
    // </PageFrame>
    <header>
      <Show when="signed-out">
        <SignInButton />
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </header>
  );
}
