import { useEffect } from "react";
import { useLocation } from "wouter";
import { usePlayerAuth } from "@/contexts/PlayerAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { User, Calendar, Mail, Phone, Award, LogOut } from "lucide-react";

export default function PlayerDashboard() {
  const { player, isAuthenticated, isLoading, logout } = usePlayerAuth();
  const [, setLocation] = useLocation();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/player-login");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  const handleLogout = async () => {
    await logout();
    setLocation("/player-login");
  };

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-4xl py-8 px-4">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!player) {
    return null;
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-b from-primary/5 to-background px-4 pt-8 pb-6">
        <div className="max-w-lg mx-auto">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold mb-1" data-testid="text-dashboard-title">
                Welcome back!
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base truncate">
                {player.playerName}
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleLogout} 
              data-testid="button-logout"
              className="flex-shrink-0 ml-4"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pb-8">
        {/* Profile Card */}
        <Card className="mt-6 shadow-sm">
          <CardContent className="p-6">
            {/* Profile Header */}
            <div className="flex items-start gap-4 mb-6">
              <Avatar className="h-16 w-16 flex-shrink-0" data-testid="avatar-profile">
                {player.profilePictureUrl && (
                  <AvatarImage 
                    src={player.profilePictureUrl} 
                    alt={`${player.name} profile picture`}
                    data-testid="img-profile-picture"
                  />
                )}
                <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                  {getInitials(player.name)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold truncate" data-testid="text-player-name">
                  {player.name}
                </h2>
                <p className="text-muted-foreground text-sm truncate" data-testid="text-display-name">
                  @{player.playerName}
                </p>
                <Badge variant="secondary" className="mt-2" data-testid="badge-skill-level">
                  {player.skillLevel}
                </Badge>
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                </div>
                <span className="text-sm truncate" data-testid="text-email">{player.email}</span>
              </div>
              
              {player.mobile && (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm" data-testid="text-mobile">{player.mobile}</span>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Quick Actions</h3>
              
              <Button 
                className="w-full h-12 justify-start text-left" 
                onClick={() => setLocation("/public-schedule")}
                data-testid="button-view-schedule"
              >
                <div className="h-8 w-8 rounded-full bg-primary-foreground/10 flex items-center justify-center mr-3 flex-shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium">View Sessions</div>
                  <div className="text-xs text-primary-foreground/70">Browse and register for sessions</div>
                </div>
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full h-12 justify-start text-left"
                onClick={() => setLocation("/player-profile")}
                data-testid="button-edit-profile"
              >
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center mr-3 flex-shrink-0">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium">Edit Profile</div>
                  <div className="text-xs text-muted-foreground">Update your information</div>
                </div>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}