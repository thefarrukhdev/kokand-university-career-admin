import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  requireSuperAdmin?: boolean;
}

export function AuthLoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground animate-pulse">Yuklanmoqda...</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requireSuperAdmin,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const effectiveRoles = requireSuperAdmin
    ? allowedRoles && allowedRoles.length > 0
      ? allowedRoles.filter((role) => role === "super_admin")
      : ["super_admin"]
    : allowedRoles;

  const hasRoleConstraint =
    Boolean(requireSuperAdmin) || Boolean(effectiveRoles && effectiveRoles.length > 0);

  if (hasRoleConstraint && !effectiveRoles?.includes(user?.role ?? "")) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
