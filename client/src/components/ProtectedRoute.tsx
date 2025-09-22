import { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: "System Admin" | "Owners";
  fallback?: ReactNode;
}

export function ProtectedRoute({ 
  children, 
  requiredRole, 
  fallback 
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // User is not authenticated at all
  if (!isAuthenticated || !user) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return (
      <div className="flex items-center justify-center min-h-64 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <Alert>
              <ShieldAlert className="h-4 w-4" />
              <AlertDescription className="text-center">
                You must be logged in to access this page.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check role-based access with flexible role mapping
  const hasRequiredRole = () => {
    if (!requiredRole) return true;
    
    // Map flexible role checking - admin role covers System Admin access
    if (requiredRole === "System Admin") {
      return user.role === "admin" || user.role === "System Admin";
    }
    
    return user.role === requiredRole;
  };

  if (requiredRole && !hasRequiredRole()) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return (
      <div className="flex items-center justify-center min-h-64 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4" />
              <AlertDescription className="text-center">
                You don't have permission to access this page. 
                {requiredRole === "System Admin" && " System Admin access required."}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // User has proper permissions
  return <>{children}</>;
}