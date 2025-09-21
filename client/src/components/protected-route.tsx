import { useAuth } from "@/contexts/auth-context";
import Login from "@/pages/login";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireRole?: "super_admin" | "admin" | "user";
  fallback?: React.ReactNode;
}

export function ProtectedRoute({ 
  children, 
  requireRole,
  fallback
}: ProtectedRouteProps) {
  const { isAuthenticated, user, isLoading } = useAuth();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return fallback || <Login />;
  }

  // Check role-based access if specified
  if (requireRole) {
    const roleHierarchy = {
      "user": 1,
      "admin": 2,  
      "super_admin": 3
    };

    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[requireRole] || 0;

    if (userLevel < requiredLevel) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
            <p className="text-muted-foreground">
              You don't have permission to access this page.
            </p>
            <p className="text-sm text-muted-foreground">
              Required role: {requireRole} | Your role: {user.role}
            </p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}