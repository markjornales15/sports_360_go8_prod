import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Users, Clock, Printer } from "lucide-react";
import type { Booking } from "@shared/schema";

interface BookingWithPlayers extends Booking {
  registeredPlayers: Array<{
    id: string;
    playerName: string;
    email: string;
  }>;
  adminAddedPlayers: Array<{
    id: string;
    playerName: string;
    email: string;
  }>;
}

export default function CourtAssignmentScreenplayView() {
  // Fetch active Open Play sessions and their players
  const { data: bookings, isLoading, isError, error } = useQuery<BookingWithPlayers[]>({
    queryKey: ["/api/bookings/open-play-with-players"],
  });

  const handlePrint = () => {
    window.print();
  };

  const handleOpenQueueManagement = (courtId: string) => {
    const url = `/queue-management/${courtId}`;
    window.open(url, `queue-management-${courtId}`, 'width=1200,height=800,scrollbars=yes,resizable=yes');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading screenplay...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <span className="text-destructive text-xl">⚠</span>
            </div>
            <h3 className="text-lg font-medium mb-2">Error Loading Screenplay</h3>
            <p className="text-muted-foreground mb-4">
              Failed to load court assignment data. Please try refreshing the page.
            </p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              data-testid="button-reload-screenplay"
            >
              Refresh Page
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeBookings = bookings?.filter(booking => booking.status === "active") || [];
  const today = new Date().toLocaleDateString();

  return (
    <div className="min-h-screen bg-background p-6 print:p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 print:mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground print:text-2xl">
            Court Assignment Screenplay
          </h1>
          <p className="text-muted-foreground mt-2 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Generated on {today}
          </p>
        </div>
        <Button 
          onClick={handlePrint}
          variant="outline"
          className="print:hidden flex items-center gap-2"
          data-testid="button-print-screenplay"
        >
          <Printer className="h-4 w-4" />
          Print Screenplay
        </Button>
      </div>

      {/* Current Court Assignments */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Current Court Assignments
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Generate court cards based on active bookings */}
          {activeBookings.flatMap(booking => 
            booking.courtNumbers?.map(courtNum => {
              const courtName = `Court ${courtNum}`;
              return (
                <Card 
                  key={`${booking.id}-${courtNum}`}
                  className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:border-orange-500"
                  onClick={() => handleOpenQueueManagement(courtName)}
                  data-testid={`court-card-${courtNum}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-lg">{courtName}</h3>
                      <Badge variant="default" className="bg-green-500 hover:bg-green-600">
                        Active
                      </Badge>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {booking.fromTime} - {booking.endTime}
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        Click to view current players
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-xs text-orange-600 font-medium">
                        🎾 Queue Management Available
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            }) || []
          )}
        </div>
      </div>

      {/* Sessions Overview */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          Active Open Play Sessions ({activeBookings.length})
        </h2>
        
        {activeBookings.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Active Sessions</h3>
              <p className="text-muted-foreground">
                There are no active Open Play sessions scheduled at this time.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {activeBookings.map((booking) => {
              const totalRegistered = (booking.registeredPlayers?.length || 0);
              const totalAdminAdded = (booking.adminAddedPlayers?.length || 0);
              const totalPlayers = totalRegistered + totalAdminAdded;
              
              return (
                <Card key={booking.id} className="overflow-hidden">
                  <CardHeader className="bg-muted/50">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span>Session #{booking.id}</span>
                        <Badge variant="secondary">
                          {booking.date}
                        </Badge>
                      </CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {booking.fromTime} - {booking.endTime}
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {totalPlayers}/{booking.maxPlayers || "∞"} players
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="p-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Registered Players */}
                      <div>
                        <h4 className="font-medium mb-3 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          Self-Registered Players ({totalRegistered})
                        </h4>
                        {totalRegistered === 0 ? (
                          <p className="text-sm text-muted-foreground italic">
                            No self-registered players
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {booking.registeredPlayers?.map((player, index) => (
                              <div 
                                key={player.id}
                                className="flex items-center justify-between p-2 rounded border"
                              >
                                <span className="font-medium">{player.playerName}</span>
                                <span className="text-xs text-muted-foreground">
                                  #{index + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Admin Added Players */}
                      <div>
                        <h4 className="font-medium mb-3 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                          Admin-Added Players ({totalAdminAdded})
                        </h4>
                        {totalAdminAdded === 0 ? (
                          <p className="text-sm text-muted-foreground italic">
                            No admin-added players
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {booking.adminAddedPlayers?.map((player, index) => (
                              <div 
                                key={player.id}
                                className="flex items-center justify-between p-2 rounded border"
                              >
                                <span className="font-medium">{player.playerName}</span>
                                <span className="text-xs text-muted-foreground">
                                  #{index + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Session Summary */}
                    <div className="mt-6 pt-4 border-t">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Session Fee:</span>
                        <span className="font-medium">${booking.totalAmountToPay || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm mt-1">
                        <span className="text-muted-foreground">Capacity Status:</span>
                        <Badge variant={totalPlayers >= (booking.maxPlayers || Infinity) ? "destructive" : "default"}>
                          {totalPlayers >= (booking.maxPlayers || Infinity) ? "Full" : "Available"}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-muted-foreground print:mt-8">
        <p>Generated by Court Manager • {today} • All times are local</p>
      </div>
    </div>
  );
}