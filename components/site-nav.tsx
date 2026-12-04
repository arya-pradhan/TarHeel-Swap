import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { getCurrentUser } from "@/lib/auth";
import { LogoutMenuItem } from "@/components/logout-menu-item";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const memberLinks = [
  { href: "/listings/new", label: "New listing" },
  { href: "/saved", label: "Saved" },
  { href: "/inbox", label: "Inbox" },
  { href: "/dashboard", label: "Dashboard" },
];

export async function SiteNav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
        <Link href="/" className="mr-auto text-lg font-semibold">
          TarHeel Swap
        </Link>
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Search">
          <SearchIcon />
        </Link>
        <ThemeToggle />

        {user ? (
          <>
            {/* On phones these links move into the avatar menu. */}
            <div className="hidden items-center gap-1 md:flex">
              {memberLinks.map((link) => (
                <Link key={link.href} href={link.href} className={buttonVariants({ variant: "ghost" })}>
                  {link.label}
                </Link>
              ))}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-full" aria-label="Account menu">
                <Avatar>
                  {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                  <AvatarFallback>{user.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {memberLinks.map((link) => (
                  <DropdownMenuItem key={link.href} className="md:hidden" render={<Link href={link.href} />}>
                    {link.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem render={<Link href="/settings" />}>Settings</DropdownMenuItem>
                <DropdownMenuSeparator />
                <LogoutMenuItem />
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Link href="/login" className={buttonVariants()}>
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
