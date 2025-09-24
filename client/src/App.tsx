import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ThemeProvider } from "@/components/theme-provider";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { PlayerAuthProvider, usePlayerAuth } from "@/contexts/PlayerAuthContext";
import Home from "@/pages/home";
import UserManagement from "@/pages/user-management";
import OpenPlayManagement from "@/pages/open-play-management";
import OpenPlayDetails from "@/pages/open-play-details";
import CourtAssignmentScreenplay from "@/pages/court-assignment-screenplay";
import CourtAssignmentScreenplayView from "@/pages/court-assignment-screenplay-view";
import QueueManagement from "@/pages/queue-management";
import CourtArena from "@/pages/court-arena";
import Login from "@/pages/login";
import PlayerRegistration from "@/pages/player-registration";
import PlayerLogin from "@/pages/player-login";
import PlayerDashboard from "@/pages/player-dashboard";
import PublicSchedule from "@/pages/public-schedule";
import NotFound from "@/pages/not-found";

function AuthenticatedRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background">
        {/* Sidebar */}
        <AppSidebar />
        
        {/* Main content area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Header */}
          <AppHeader />
          
          {/* Page content */}
          <main className="flex-1 overflow-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <Switch>
                <Route path="/" component={Home} />
                <Route path="/users" component={UserManagement} />
                <Route path="/open-play/:id" component={OpenPlayDetails} />
                <Route path="/open-play" component={OpenPlayManagement} />
                {/* Fallback to 404 for authenticated users */}
                <Route component={NotFound} />
              </Switch>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function Router() {
  const { isAuthenticated: isAdminAuthenticated, isLoading: isAdminLoading } = useAuth();
  const { isAuthenticated: isPlayerAuthenticated, isLoading: isPlayerLoading } = usePlayerAuth();

  console.log("Router state:", { 
    isAdminAuthenticated, 
    isAdminLoading, 
    isPlayerAuthenticated, 
    isPlayerLoading 
  });

  // Show loading screen only briefly during initial auth check
  if (isAdminLoading || isPlayerLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-yellow-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-yellow-700 text-xl">Loading authentication...</p>
        </div>
      </div>
    );
  }

  // Admin authenticated routes
  if (isAdminAuthenticated) {
    const style = {
      "--sidebar-width": "16rem",
      "--sidebar-width-icon": "3rem",
    };

    return (
      <SidebarProvider style={style as React.CSSProperties}>
        <div className="flex h-screen w-full bg-background">
          {/* Sidebar */}
          <AppSidebar />
          
          {/* Main content area */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Header */}
            <AppHeader />
            
            {/* Page content */}
            <main className="flex-1 overflow-auto">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <Switch>
                  <Route path="/" component={Home} />
                  <Route path="/users" component={UserManagement} />
                  <Route path="/open-play/:id" component={OpenPlayDetails} />
                  <Route path="/open-play" component={OpenPlayManagement} />
                  <Route path="/court-assignment-screenplay" component={CourtAssignmentScreenplay} />
                  <Route path="/court-assignment-screenplay-view" component={CourtAssignmentScreenplayView} />
                  <Route path="/queue-management/:courtId" component={QueueManagement} />
                  <Route path="/court-arena/:courtName" component={CourtArena} />
                  <Route component={NotFound} />
                </Switch>
              </div>
            </main>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  // Player authenticated routes
  if (isPlayerAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Switch>
          <Route path="/player-dashboard" component={PlayerDashboard} />
          <Route path="/public-schedule" component={PublicSchedule} />
          <Route component={PlayerDashboard} /> {/* Default to player dashboard */}
        </Switch>
      </div>
    );
  }

  // Public routes (neither admin nor player authenticated)
  return (
    <div className="min-h-screen bg-background">
      <Switch>
        <Route path="/player-registration" component={PlayerRegistration} />
        <Route path="/player-login" component={PlayerLogin} />
        <Route component={Login} /> {/* Default to admin login */}
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="court-booking-theme">
        <TooltipProvider>
          <AuthProvider>
            <PlayerAuthProvider>
              <Toaster />
              <Router />
            </PlayerAuthProvider>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
