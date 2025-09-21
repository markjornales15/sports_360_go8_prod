import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogIn, Calendar, Users, Shield } from "lucide-react";
import logoUrl from "@assets/TPG_1758442491678.jpg";

export default function Login() {
  const { isAuthenticated, login, isLoading } = useAuth();

  // Redirect to home if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      window.location.href = "/";
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <img 
              src={logoUrl} 
              alt="TPG Logo" 
              className="h-16 w-16 rounded-full object-cover"
            />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold">
              Court Rental System
            </CardTitle>
            <CardDescription className="mt-2">
              Sign in to manage court bookings and reservations
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Features Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Manage court bookings and schedules</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Users className="h-4 w-4 text-primary" />
              <span>Track rentals and player information</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-primary" />
              <span>Secure authentication with Replit</span>
            </div>
          </div>
          
          {/* Login Button */}
          <Button 
            onClick={login}
            className="w-full"
            size="lg"
            data-testid="button-login"
          >
            <LogIn className="mr-2 h-4 w-4" />
            Sign in with Replit
          </Button>
          
          <p className="text-xs text-center text-muted-foreground">
            Use your Replit account to access the court booking system
          </p>
        </CardContent>
      </Card>
    </div>
  );
}