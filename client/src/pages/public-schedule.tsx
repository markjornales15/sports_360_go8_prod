import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { usePlayerAuth } from "@/contexts/PlayerAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format, parseISO } from "date-fns";
import { Calendar, Clock, Users, MapPin, DollarSign } from "lucide-react";

interface BookingWithCounts {
  id: string;
  rentalType: string;
  courtNumbers: string[];
  date: string;
  fromTime: string;
  endTime: string;
  renterName: string;
  maxPlayers?: number;
  isFree?: boolean;
  sessionPrice?: string;
  allowWaitlist?: boolean;
  registrationCount: number;
  spotsAvailable: number | null;
  isFull: boolean;
}

export default function PublicSchedule() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { player, isAuthenticated, isLoading } = usePlayerAuth();
  const [registering, setRegistering] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/player-login");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  const { data: schedule, isLoading: isLoadingSchedule } = useQuery({
    queryKey: ["/api/public/schedule"],
  }) as { data: BookingWithCounts[] | undefined; isLoading: boolean };

  const registerMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const response = await apiRequest("POST", "/api/registrations", {
        bookingId,
      });
      return await response.json();
    },
    onSuccess: (data, bookingId) => {
      toast({
        title: "Registration Successful!",
        description: data.status === "waitlisted" 
          ? `You've been added to the waitlist (position ${data.waitlistPosition})`
          : "You're registered for the session!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/public/schedule"] });
      setRegistering(null);
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to register for session.",
        variant: "destructive",
      });
      setRegistering(null);
    },
  });

  const handleRegister = (bookingId: string) => {
    setRegistering(bookingId);
    registerMutation.mutate(bookingId);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !player) {
    return null; // Will redirect to login
  }

  if (schedule === undefined) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading schedule...</p>
          </div>
        </div>
      </div>
    );
  }

  const groupedSchedule = schedule?.reduce((acc, booking) => {
    const date = booking.date;
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(booking);
    return acc;
  }, {} as Record<string, BookingWithCounts[]>) || {};

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Open Play Schedule</h1>
        <p className="text-muted-foreground">
          Register for upcoming Open Play sessions
        </p>
      </div>

      {Object.keys(groupedSchedule).length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Sessions Available</h3>
            <p className="text-muted-foreground">
              There are no upcoming Open Play sessions at this time.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedSchedule)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, bookings]) => (
              <div key={date} className="space-y-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {format(parseISO(date), "EEEE, MMMM d, yyyy")}
                </h2>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {bookings
                    .sort((a, b) => a.fromTime.localeCompare(b.fromTime))
                    .map((booking) => (
                      <Card key={booking.id} className="relative">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg">
                              {booking.renterName}
                            </CardTitle>
                            <div className="flex flex-col gap-1">
                              {!booking.isFree && (
                                <Badge variant="secondary" className="text-xs">
                                  <DollarSign className="h-3 w-3 mr-1" />
                                  ${booking.sessionPrice}
                                </Badge>
                              )}
                              {booking.isFree && (
                                <Badge variant="outline" className="text-xs">
                                  Free
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-3">
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span>{booking.fromTime} - {booking.endTime}</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span>Court {booking.courtNumbers.join(", ")}</span>
                            </div>

                            {booking.maxPlayers && (
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <span>
                                  {booking.registrationCount} / {booking.maxPlayers} players
                                </span>
                                {booking.spotsAvailable !== null && (
                                  <Badge variant={booking.spotsAvailable > 0 ? "outline" : "destructive"}>
                                    {booking.spotsAvailable > 0 
                                      ? `${booking.spotsAvailable} spots left`
                                      : "Full"
                                    }
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>

                          <Button
                            onClick={() => handleRegister(booking.id)}
                            disabled={
                              registering === booking.id ||
                              (booking.isFull && !booking.allowWaitlist)
                            }
                            className="w-full"
                            variant={booking.isFull && booking.allowWaitlist ? "outline" : "default"}
                            data-testid={`button-register-${booking.id}`}
                          >
                            {registering === booking.id
                              ? "Registering..."
                              : booking.isFull && booking.allowWaitlist
                              ? "Join Waitlist"
                              : booking.isFull
                              ? "Session Full"
                              : "Register"
                            }
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}