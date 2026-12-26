import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { accountsEnabled } from "@/lib/neon";
import { cn } from "@/lib/utils";

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-md px-2.5 py-2 text-sm font-medium hover:bg-muted sm:px-3", isActive && "text-primary");

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 whitespace-nowrap text-lg font-bold text-primary">
      <img src="/icon.svg" alt="" width={28} height={28} />
      Yoga Flow
    </Link>
  );
}

export default function Layout() {
  const { user, loading, signOut } = useAuth();
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav aria-label="Main" className="flex items-center sm:gap-1">
            <NavLink to="/build" className={navLink}>Build</NavLink>
            {accountsEnabled && user && <NavLink to="/flows" className={navLink}>My flows</NavLink>}
            {accountsEnabled && !loading && (user ? (
              <button type="button" className={navLink({ isActive: false })}
                onClick={() => signOut().then(() => toast("You're signed out."), (e: Error) => toast.error(e.message))}>
                Sign out
              </button>
            ) : pathname !== "/sign-in" && <NavLink to="/sign-in" className={navLink}>Sign in</NavLink>)}
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p className="max-w-xl">
            Listen to your body. Ease off if anything hurts, and check with a doctor first if you are pregnant,
            injured or managing a health condition.
          </p>
          <p>Made in New Jersey by <a className="underline underline-offset-4 hover:text-foreground" href="https://lapscher.com">Yoel Lapscher</a></p>
        </div>
      </footer>
    </div>
  );
}
