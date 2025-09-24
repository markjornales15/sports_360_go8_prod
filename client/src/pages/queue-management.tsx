import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface QueuePlayer {
  id: number;
  playerName: string;
  email?: string;
  profilePicture?: string;
}

interface CourtQueueData {
  courtName: string;
  team1: QueuePlayer[];
  team2: QueuePlayer[];
}

export default function QueueManagement() {
  const params = useParams();
  const courtId = params.courtId;

  // Fetch current players for the specific court
  const { data: queueData, isLoading, isError } = useQuery<CourtQueueData>({
    queryKey: ["/api/courts", courtId, "queue"],
  });

  const handleBack = () => {
    window.close(); // Close the popup window
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-white">Loading queue...</p>
        </div>
      </div>
    );
  }

  if (isError || !queueData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <Card className="max-w-md bg-gray-800 border-gray-700">
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
              <span className="text-red-500 text-xl">⚠</span>
            </div>
            <h3 className="text-lg font-medium mb-2 text-white">Error Loading Queue</h3>
            <p className="text-gray-400 mb-4">
              Failed to load queue data for this court.
            </p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="border-gray-600 text-white hover:bg-gray-700"
              data-testid="button-reload-queue"
            >
              Refresh
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const PlayerCard = ({ player, teamColor }: { player: QueuePlayer; teamColor: string }) => (
    <div className="flex flex-col items-center space-y-2" data-testid={`player-card-${player.id}`}>
      <div className={`w-20 h-20 rounded-full border-4 ${teamColor} overflow-hidden bg-gray-700`}>
        {player.profilePicture ? (
          <img 
            src={player.profilePicture} 
            alt={player.playerName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white text-2xl font-bold">
            {player.playerName.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <span className="text-white font-medium text-sm text-center" data-testid={`player-name-${player.id}`}>
        {player.playerName}
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-orange-900 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <Button
          onClick={handleBack}
          variant="ghost"
          className="text-white hover:bg-gray-700"
          data-testid="button-back-to-screenplay"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Screenplay
        </Button>
        <h1 className="text-white text-2xl font-bold">Queue Management</h1>
        <div></div> {/* Spacer for centering */}
      </div>

      {/* Main Queue Display */}
      <div className="max-w-4xl mx-auto">
        {/* Court Header */}
        <div className="text-center mb-8">
          <div className="inline-block bg-gradient-to-r from-orange-600 to-orange-500 px-8 py-4 rounded-lg shadow-lg">
            <h2 className="text-white text-3xl font-bold" data-testid="court-title">
              {queueData.courtName}
            </h2>
          </div>
        </div>

        {/* Teams Display */}
        <div className="bg-gray-800/50 rounded-xl p-8 shadow-2xl backdrop-blur-sm border border-gray-700">
          <div className="grid grid-cols-3 items-center gap-8">
            {/* Team 1 */}
            <div className="text-center">
              <h3 className="text-orange-400 text-xl font-bold mb-6" data-testid="team1-header">
                TEAM 1
              </h3>
              <div className="grid grid-cols-1 gap-6">
                {queueData.team1.map((player) => (
                  <PlayerCard 
                    key={player.id} 
                    player={player} 
                    teamColor="border-orange-400"
                  />
                ))}
              </div>
            </div>

            {/* VS Indicator */}
            <div className="text-center">
              <div className="bg-gradient-to-r from-orange-600 to-orange-500 w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-lg">
                <span className="text-white text-2xl font-bold" data-testid="vs-indicator">VS</span>
              </div>
            </div>

            {/* Team 2 */}
            <div className="text-center">
              <h3 className="text-orange-400 text-xl font-bold mb-6" data-testid="team2-header">
                TEAM 2
              </h3>
              <div className="grid grid-cols-1 gap-6">
                {queueData.team2.map((player) => (
                  <PlayerCard 
                    key={player.id} 
                    player={player} 
                    teamColor="border-orange-400"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-gray-400 text-sm font-medium" data-testid="powered-by-footer">
            POWERED BY QUE TECHNOLOGY INC.
          </p>
        </div>
      </div>
    </div>
  );
}