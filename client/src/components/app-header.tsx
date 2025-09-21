import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Calendar, LogOut, Settings, User, Shield, Users } from "lucide-react";
import { Link, useLocation } from "wouter";
import logoUrl from "@assets/TPG_1758442491678.jpg";

export function AppHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();

  const getUserInitials = (username: string, email: string) => {
    if (username && username.length >= 2) {
      return username.slice(0, 2).toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "super_admin":
        return "Super Admin";
      case "admin":
        return "Admin";
      default:
        return "User";
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "super_admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "admin":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <img 
              src={logoUrl} 
              alt="TPG Logo" 
              className="h-8 w-8 rounded-full object-cover"
            />
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h1 className="text-lg font-semibold">Court Rental System</h1>
            </div>
          </div>

          {/* Navigation */}
          {isAuthenticated && user && (
            <nav className="hidden md:flex items-center gap-4">
              <Link href="/">
                <Button 
                  variant={location === "/" ? "default" : "ghost"}
                  size="sm"
                  data-testid="nav-bookings"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Bookings
                </Button>
              </Link>
              {user.role === "super_admin" && (
                <Link href="/users">
                  <Button 
                    variant={location === "/users" ? "default" : "ghost"}
                    size="sm"
                    data-testid="nav-users"
                  >
                    <Users className="mr-2 h-4 w-4" />
                    User Management
                  </Button>
                </Link>
              )}
            </nav>
          )}

          {/* User Section */}
          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="" />
                      <AvatarFallback className="text-xs">
                        {getUserInitials(user.username, user.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-start text-sm">
                      <span className="font-medium" data-testid="text-username">
                        {user.username || user.email}
                      </span>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${getRoleColor(user.role)}`}
                        data-testid="badge-user-role"
                      >
                        {user.role === "super_admin" && <Shield className="h-3 w-3 mr-1" />}
                        {getRoleLabel(user.role)}
                      </Badge>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="space-y-1">
                      <p className="text-sm font-medium" data-testid="text-user-email">
                        {user.email}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {getRoleLabel(user.role)}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem data-testid="menu-profile">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  {(user.role === "super_admin" || user.role === "admin") && (
                    <DropdownMenuItem data-testid="menu-settings">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={logout}
                    className="text-red-600 dark:text-red-400"
                    data-testid="button-logout"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                onClick={() => window.location.href = "/login"}
                data-testid="button-login-header"
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}