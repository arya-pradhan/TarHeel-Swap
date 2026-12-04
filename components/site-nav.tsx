import Link from "next/link";
import { HeartIcon, HouseIcon, LayoutDashboardIcon, PlusIcon, SettingsIcon } from "lucide-react";

import { getCurrentUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/conversations";
import { InboxLink } from "@/components/inbox-link";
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

const navButton = buttonVariants({ variant: "ghost" });

// On phones these move into the avatar menu; Inbox stays in the bar so its unread badge is visible.
const menuLinks = [
  { href: "/listings/new", label: "New listing", icon: PlusIcon },
  { href: "/saved", label: "Saved", icon: HeartIcon },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
];

export async function SiteNav() {
  const user = await getCurrentUser();
  const unreadCount = user ? await getUnreadCount(user.id) : 0;
  const [newListing, saved, dashboard] = menuLinks;

  const navLink = (link: (typeof menuLinks)[number]) => (
    <Link key={link.href} href={link.href} className={buttonVariants({ variant: "ghost", className: "hidden md:inline-flex" })}>
      <link.icon />
      {link.label}
    </Link>
  );

  return (
    <header className="border-b bg-band">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4">
        <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-extrabold tracking-tight font-stretch-expanded">
          <span className="size-3 rotate-45 bg-carolina" aria-hidden />
          TarHeel Swap
        </Link>
        <Link href="/" className={navButton} aria-label="Home">
          <HouseIcon />
          <span className="hidden sm:inline">Home</span>
        </Link>
        <ThemeToggle />

        {user ? (
          <>
            {navLink(newListing)}
            {navLink(saved)}
            <InboxLink
              userId={user.id}
              initialCount={unreadCount}
              className={navButton}
              labelClassName="hidden md:inline"
            />
            {navLink(dashboard)}
            <DropdownMenu>
              <DropdownMenuTrigger className="ml-1 rounded-full" aria-label="Account menu">
                <Avatar>
                  {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                  <AvatarFallback>{user.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {menuLinks.map((link) => (
                  <DropdownMenuItem key={link.href} className="md:hidden" render={<Link href={link.href} />}>
                    <link.icon />
                    {link.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem render={<Link href="/settings" />}>
                  <SettingsIcon />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <LogoutMenuItem />
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Link href="/login" className={buttonVariants({ className: "ml-1" })}>
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
