import { createContext, useContext, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email: string;
  username: string;
  role: "super_admin" | "admin" | "user";
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Query user info from the backend
  const { 
    data: user, 
    isLoading,
    error 
  } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Update authentication status based on user data
  useEffect(() => {
    setIsAuthenticated(!!user && !error);
  }, [user, error]);

  const login = () => {
    // Redirect to Replit Auth login
    window.location.href = "/api/login";
  };

  const logout = async () => {
    // Call logout endpoint which handles session cleanup
    window.location.href = "/api/logout";
  };

  const value = {
    user: user || null,
    isLoading,
    isAuthenticated,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}