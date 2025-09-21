import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import { ProtectedRoute } from "@/components/protected-route";
import { AppHeader } from "@/components/app-header";
import Home from "@/pages/home";
import Login from "@/pages/login";
import UserManagement from "@/pages/user-management";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/users">
        <ProtectedRoute requireRole="super_admin">
          <div className="min-h-screen bg-background">
            <AppHeader />
            <main className="container mx-auto px-4 py-6">
              <UserManagement />
            </main>
          </div>
        </ProtectedRoute>
      </Route>
      <Route path="/">
        <ProtectedRoute>
          <div className="min-h-screen bg-background">
            <AppHeader />
            <main className="container mx-auto px-4 py-6">
              <Home />
            </main>
          </div>
        </ProtectedRoute>
      </Route>
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
