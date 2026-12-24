import { useRef, useState } from "react";
import type { CurrentUser } from "@/lib/api";
import { editionDate, initials } from "@/lib/formatting";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IndexNav } from "./index-nav";
import { useLogout } from "@/hooks/use-logout";
import { useAuthStore } from "@/stores/auth-store";
import { InlineError } from "@/components/feedback/inline-error";

function MemberControls({ user }: { user: CurrentUser }) {
  const [indexOpen, setIndexOpen] = useState(false);
  const indexDestination = useRef<string | null>(null);
  const logout = useLogout();
  const isSigningOut = useAuthStore((state) => state.isSigningOut);

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 md:justify-end">
      <Dialog open={indexOpen} onOpenChange={setIndexOpen}>
        <DialogTrigger render={<Button variant="outline" className="md:hidden" />}>
          Index
        </DialogTrigger>
        <DialogContent
          className="index-sheet"
          finalFocus={() => {
            const destination = indexDestination.current;
            indexDestination.current = null;
            return destination ? document.querySelector<HTMLElement>(destination) : true;
          }}
        >
          <DialogTitle className="mb-2 text-2xl font-semibold tracking-tight">
            The index.
          </DialogTitle>
          <DialogDescription className="mb-10 text-ink-soft">
            Find your place in the almanac.
          </DialogDescription>
          <IndexNav
            onNavigate={(destination) => {
              indexDestination.current = destination;
              setIndexOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" className="min-w-0 max-w-full px-2" />}
          disabled={isSigningOut}
        >
          <Avatar className="size-7" aria-hidden="true">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
            <AvatarFallback>{initials(user.displayName || user.username)}</AvatarFallback>
          </Avatar>
          <span className="max-w-32 truncate text-sm">
            {isSigningOut ? "Signing out…" : user.displayName || user.username}
          </span>
          <span aria-hidden="true" className="ml-1 text-xs">
            ⌄
          </span>
          <span className="sr-only">Account menu</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52 max-w-[calc(100vw-2rem)]">
          <div className="border-b px-3 py-3 text-xs text-ink-soft">
            Signed in as <span className="font-medium text-ink">@{user.username}</span>
          </div>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => logout.mutate()}
            disabled={isSigningOut}
          >
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {logout.isError && <InlineError>Couldn’t sign out. Please try again.</InlineError>}
    </div>
  );
}

export function Masthead({ user }: { user?: CurrentUser }) {
  return (
    <header className="pt-5 md:pt-8">
      <div className="flex flex-wrap justify-between gap-2 border-b pb-3 text-xs text-ink-soft">
        <span className="eyebrow">An independent corner of the internet</span>
        <span className="folio">{editionDate()}</span>
      </div>
      <div className="double-rule grid items-end gap-6 py-6 md:grid-cols-[1fr_auto] md:py-8">
        <a href="/" className="wordmark w-fit" aria-label="Odin Book home">
          odin book<span className="text-olive">.</span>
        </a>
        {user ? (
          <MemberControls user={user} />
        ) : (
          <p className="max-w-48 text-sm leading-relaxed text-ink-soft">
            A place for people.
            <br />A page for their stories.
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-b py-3">
        <p className="eyebrow text-ink-soft">{user ? "The daily page" : "The community almanac"}</p>
        <p className="folio text-xs text-ink-soft">
          Vol. 01 <span aria-hidden="true">—</span> {user ? "Folio 001" : "The opening page"}
        </p>
      </div>
    </header>
  );
}
