import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loading } from "@/components/Message";
import { useAuth } from "@/lib/auth";

export default function RequireUser() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(pathname)}`} replace />;
  return <Outlet />;
}
