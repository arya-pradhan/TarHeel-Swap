import Link from "next/link";
import { HouseIcon } from "lucide-react";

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

// The nav sits on black in both themes, so its ghost buttons use light-on-dark colors.
const navButton = buttonVariants({
  variant: "ghost",
  className: "text-white/80 hover:bg-white/10 hover:text-white dark:hover:bg-white/10",
});

const memberLinks = [
  { href: "/listings/new", label: "New listing" },
  { href: "/saved", label: "Saved" },
  { href: "/inbox", label: "Inbox" },
  { href: "/dashboard", label: "Dashboard" },
];

export async function SiteNav() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-white/10 bg-black text-white">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4">
        <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-extrabold tracking-tight font-stretch-expanded">
          <span className="size-3 rotate-45 bg-carolina" aria-hidden />
          TarHeel Swap
        </Link>
        <Link href="/" className={navButton} aria-label="Home">
          <HouseIcon />
          <span className="hidden sm:inline">Home</span>
        </Link>
        <ThemeToggle className="text-white/80 hover:bg-white/10 hover:text-white dark:hover:bg-white/10" />

        {user ? (
          <>
            {/* On phones these links move into the avatar menu. */}
            <div className="hidden items-center gap-1 md:flex">
              {memberLinks.map((link) => (
                <Link key={link.href} href={link.href} className={navButton}>
                  {link.label}
                </Link>
              ))}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger className="ml-1 rounded-full" aria-label="Account menu">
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
          <Link href="/login" className={buttonVariants({ className: "ml-1 bg-white text-black hover:bg-white/85" })}>
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
