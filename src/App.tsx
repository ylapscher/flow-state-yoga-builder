import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import Layout from "@/components/Layout";
import { Loading, Message } from "@/components/Message";
import RequireUser from "@/components/RequireUser";
import { AuthProvider } from "@/lib/auth";
import Landing from "@/pages/Landing";

const Build = lazy(() => import("@/pages/Build"));
const Flows = lazy(() => import("@/pages/Flows"));
const Practice = lazy(() => import("@/pages/Practice"));
const SavedFlow = lazy(() => import("@/pages/SavedFlow"));
const Shared = lazy(() => import("@/pages/Shared"));
const SignIn = lazy(() => import("@/pages/SignIn"));

const TITLES: [RegExp, string][] = [
  [/practice$/, "Practice"], [/^\/build/, "Build a flow"], [/^\/flows/, "My flows"],
  [/^\/s\//, "Shared flow"], [/^\/sign-in/, "Sign in"],
];

/** New page: start at the top, with its own title. */
function PageChange() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const title = TITLES.find(([path]) => path.test(pathname))?.[1];
    document.title = title ? `${title} | Yoga Flow` : "Yoga Flow: a yoga class that fits the time you have";
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PageChange />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/practice" element={<Practice />} />
            <Route path="/s/:token/practice" element={<Practice />} />
            <Route element={<RequireUser />}>
              <Route path="/flows/:id/practice" element={<Practice />} />
            </Route>
            <Route element={<Layout />}>
              <Route index element={<Landing />} />
              <Route path="/build" element={<Build />} />
              <Route path="/sign-in" element={<SignIn />} />
              <Route path="/s/:token" element={<Shared />} />
              <Route element={<RequireUser />}>
                <Route path="/flows" element={<Flows />} />
                <Route path="/flows/:id" element={<SavedFlow />} />
              </Route>
              {/* Addresses from the previous version. */}
              <Route path="/create-sequence" element={<Navigate to="/build" replace />} />
              <Route path="/auth" element={<Navigate to="/sign-in" replace />} />
              <Route path="*" element={<Message title="Page not found" body="That address doesn't lead anywhere." />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster position="bottom-center" toastOptions={{ className: "print:hidden" }} />
    </AuthProvider>
  );
}
