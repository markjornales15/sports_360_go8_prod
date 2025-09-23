import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Player {
  id: string;
  name: string;
  playerName: string;
  email: string;
  mobile?: string;
  profilePictureUrl?: string;
  skillLevel: string;
  emailVerified: boolean;
  createdAt: string;
}

interface PlayerAuthContextType {
  player: Player | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (data: any) => Promise<void>;
}

const PlayerAuthContext = createContext<PlayerAuthContextType | undefined>(undefined);

export function PlayerAuthProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  // Check authentication status on mount
  const { data: authData, error } = useQuery({
    queryKey: ["/api/player-auth/me"],
    retry: false,
  });

  useEffect(() => {
    if (authData && (authData as any).player) {
      setPlayer((authData as any).player);
    } else if (error) {
      setPlayer(null);
    }
    setIsLoading(false);
  }, [authData, error]);

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await apiRequest("POST", "/api/player-auth/login", { email, password });
      return await response.json();
    },
    onSuccess: (data) => {
      setPlayer(data.player);
      queryClient.invalidateQueries({ queryKey: ["/api/player-auth/me"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/player-auth/logout");
      return await response.json();
    },
    onSuccess: () => {
      setPlayer(null);
      queryClient.clear();
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/player-auth/register", data);
      return await response.json();
    },
  });

  const login = async (email: string, password: string) => {
    await loginMutation.mutateAsync({ email, password });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const register = async (data: any) => {
    await registerMutation.mutateAsync(data);
  };

  const isAuthenticated = !!player;

  return (
    <PlayerAuthContext.Provider
      value={{
        player,
        isAuthenticated,
        isLoading,
        login,
        logout,
        register,
      }}
    >
      {children}
    </PlayerAuthContext.Provider>
  );
}

export function usePlayerAuth() {
  const context = useContext(PlayerAuthContext);
  if (context === undefined) {
    throw new Error("usePlayerAuth must be used within a PlayerAuthProvider");
  }
  return context;
}