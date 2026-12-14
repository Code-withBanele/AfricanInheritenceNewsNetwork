import { useEffect } from "react";
import { Outlet, useLocation, useNavigation } from "react-router";
import { useSite, useTheme } from "@/lib/hooks";
import Footer from "./Footer";
import Nav from "./Nav";

export default function Layout() {
  const { pathname } = useLocation();
  const isLoading = useNavigation().state !== "idle";
  useTheme(useSite().theme);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      {isLoading && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-accent animate-[loading_4s_cubic-bezier(.1,.7,.3,1)_0.15s_both]"
        />
      )}
      <Nav />
      <main className="flex-1" aria-busy={isLoading}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
