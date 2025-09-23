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
    <div className="container mx-auto max-w-4xl py-8 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-dashboard-title">Player Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {player.playerName}!</p>
        </div>
        <Button variant="outline" onClick={handleLogout} data-testid="button-logout">
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Picture */}
            <div className="flex flex-col items-center space-y-4">
              <Avatar className="h-24 w-24" data-testid="avatar-profile">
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
              <div className="text-center">
                <h3 className="text-lg font-semibold" data-testid="text-player-name">{player.name}</h3>
                <p className="text-muted-foreground" data-testid="text-display-name">@{player.playerName}</p>
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm" data-testid="text-email">{player.email}</span>
              </div>
              {player.mobile && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm" data-testid="text-mobile">{player.mobile}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Award className="h-4 w-4 text-muted-foreground" />
                <Badge variant="secondary" data-testid="badge-skill-level">{player.skillLevel}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full justify-start" 
              onClick={() => setLocation("/public-schedule")}
              data-testid="button-view-schedule"
            >
              <Calendar className="mr-2 h-4 w-4" />
              View Available Sessions
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => setLocation("/player-profile")}
              data-testid="button-edit-profile"
            >
              <User className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}