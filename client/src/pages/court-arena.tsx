import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface CourtPlayer {
  id: string;
  playerName: string;
  email: string;
  profilePictureUrl?: string | null;
}

interface CourtQueueData {
  courtName: string;
  team1: CourtPlayer[];
  team2: CourtPlayer[];
}

export default function CourtArena() {
  const params = useParams();
  const courtName = decodeURIComponent(params.courtName || "");
  
  // Fetch players for the court
  const { data: courtData, isLoading, isError } = useQuery<CourtQueueData>({
    queryKey: [`/api/courts/${encodeURIComponent(courtName)}/queue`],
  });

  const getPlayerInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-900 via-orange-800 to-orange-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading arena...</div>
      </div>
    );
  }

  if (isError || !courtData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-900 via-orange-800 to-orange-900 flex items-center justify-center">
        <div className="text-center text-white p-8">
          <div className="text-2xl font-bold mb-4">Arena Access Error</div>
          <div className="text-lg mb-4">Failed to load court data</div>
          <div className="text-sm opacity-80 mb-6">
            This may be due to authentication issues. Please ensure you're logged in as an admin.
          </div>
          <Button 
            onClick={() => window.location.href = '/admin'}
            className="bg-white text-orange-900 hover:bg-orange-100"
          >
            Return to Admin Panel
          </Button>
        </div>
      </div>
    );
  }

  const team1Players = courtData.team1 || [];
  const team2Players = courtData.team2 || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-900 via-orange-800 to-orange-900 overflow-hidden relative">
      {/* Background Arena Effect */}
      <div className="absolute inset-0 bg-black/30"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-orange-500/10 to-transparent"></div>
      
      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-8">
        {/* Court Name Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-black font-bold text-2xl px-8 py-4 rounded-lg shadow-2xl border-2 border-white/20">
            {courtName.toUpperCase()}
          </div>
        </div>

        {/* Team Headers */}
        <div className="flex justify-between items-center w-full max-w-6xl mb-8">
          <div className="bg-gradient-to-r from-white to-gray-200 text-black font-bold text-xl px-6 py-3 rounded-lg shadow-xl border-2 border-orange-300 transform -skew-x-12">
            <span className="skew-x-12 block">TEAM 1</span>
          </div>
          <div className="bg-gradient-to-r from-white to-gray-200 text-black font-bold text-xl px-6 py-3 rounded-lg shadow-xl border-2 border-orange-300 transform skew-x-12">
            <span className="-skew-x-12 block">TEAM 2</span>
          </div>
        </div>

        {/* Players Arena */}
        <div className="flex items-center justify-center gap-16 w-full max-w-6xl">
          {/* Team 1 Players */}
          <div className="flex gap-8">
            {team1Players.map((player, index) => (
              <div key={player.id} className="flex flex-col items-center">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 p-1 shadow-2xl">
                    <Avatar className="w-full h-full border-4 border-white shadow-xl">
                      {player.profilePictureUrl && (
                        <AvatarImage 
                          src={player.profilePictureUrl} 
                          alt={player.playerName}
                          className="object-cover"
                        />
                      )}
                      <AvatarFallback className="bg-gradient-to-br from-orange-200 to-orange-300 text-orange-800 font-bold text-2xl">
                        {getPlayerInitials(player.playerName)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  {/* Player Name */}
                  <div className="mt-4 bg-black/70 text-white px-4 py-2 rounded-lg text-center font-semibold text-lg shadow-xl">
                    {player.playerName}
                  </div>
                </div>
              </div>
            ))}
            {/* Empty slots for Team 1 */}
            {Array.from({ length: 2 - team1Players.length }).map((_, index) => (
              <div key={`empty-team1-${index}`} className="flex flex-col items-center">
                <div className="w-32 h-32 rounded-full bg-gray-400/50 border-4 border-dashed border-white/50 flex items-center justify-center shadow-xl">
                  <span className="text-white/70 font-semibold">EMPTY</span>
                </div>
                <div className="mt-4 bg-black/50 text-white/70 px-4 py-2 rounded-lg text-center font-semibold text-lg">
                  No Player
                </div>
              </div>
            ))}
          </div>

          {/* VS Indicator */}
          <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-black font-black text-4xl px-8 py-6 rounded-full shadow-2xl border-4 border-white transform rotate-12 hover:rotate-0 transition-transform duration-300">
            VS
          </div>

          {/* Team 2 Players */}
          <div className="flex gap-8">
            {team2Players.map((player, index) => (
              <div key={player.id} className="flex flex-col items-center">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 p-1 shadow-2xl">
                    <Avatar className="w-full h-full border-4 border-white shadow-xl">
                      {player.profilePictureUrl && (
                        <AvatarImage 
                          src={player.profilePictureUrl} 
                          alt={player.playerName}
                          className="object-cover"
                        />
                      )}
                      <AvatarFallback className="bg-gradient-to-br from-orange-200 to-orange-300 text-orange-800 font-bold text-2xl">
                        {getPlayerInitials(player.playerName)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  {/* Player Name */}
                  <div className="mt-4 bg-black/70 text-white px-4 py-2 rounded-lg text-center font-semibold text-lg shadow-xl">
                    {player.playerName}
                  </div>
                </div>
              </div>
            ))}
            {/* Empty slots for Team 2 */}
            {Array.from({ length: 2 - team2Players.length }).map((_, index) => (
              <div key={`empty-team2-${index}`} className="flex flex-col items-center">
                <div className="w-32 h-32 rounded-full bg-gray-400/50 border-4 border-dashed border-white/50 flex items-center justify-center shadow-xl">
                  <span className="text-white/70 font-semibold">EMPTY</span>
                </div>
                <div className="mt-4 bg-black/50 text-white/70 px-4 py-2 rounded-lg text-center font-semibold text-lg">
                  No Player
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-16">
          <div className="bg-black/60 text-white px-6 py-3 rounded-lg border border-orange-400/50">
            <p className="text-center font-semibold text-lg tracking-wider">
              POWERED BY: QoB TECHNOLOGY INC.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}