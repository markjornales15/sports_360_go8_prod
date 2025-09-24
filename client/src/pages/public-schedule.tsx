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
import { Calendar, Clock, Users, MapPin } from "lucide-react";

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
  isPlayerRegistered?: boolean; // New field for registration status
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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-b from-primary/5 to-background px-4 pt-8 pb-6">
        <div className="max-w-lg mx-auto text-center">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2" data-testid="text-schedule-title">
            Open Play Schedule
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Register for upcoming Open Play sessions
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pb-8">
        {Object.keys(groupedSchedule).length === 0 ? (
          <Card className="mt-6">
            <CardContent className="text-center py-12">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Sessions Available</h3>
              <p className="text-muted-foreground text-sm">
                There are no upcoming Open Play sessions at this time.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6 mt-6">
            {Object.entries(groupedSchedule)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, bookings]) => (
                <div key={date} className="space-y-3">
                  {/* Date Header */}
                  <div className="flex items-center gap-2 px-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-lg font-semibold">
                      {format(parseISO(date), "EEEE, MMMM d, yyyy")}
                    </h2>
                  </div>

                  {/* Session Cards */}
                  <div className="space-y-3">
                    {bookings
                      .sort((a, b) => a.fromTime.localeCompare(b.fromTime))
                      .map((booking) => (
                        <Card 
                          key={booking.id} 
                          className="shadow-sm border-l-4 border-l-primary/20 hover-elevate transition-all duration-200"
                          data-testid={`card-session-${booking.id}`}
                        >
                          <CardContent className="p-4">
                            {/* Header Row */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-base mb-1 truncate">
                                  {booking.renterName}
                                </h3>
                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                  <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                                  <span>{booking.fromTime} - {booking.endTime}</span>
                                </div>
                              </div>
                              
                              {/* Price Badge */}
                              <div className="ml-3 flex-shrink-0">
                                {!booking.isFree ? (
                                  <Badge variant="secondary" className="text-xs font-medium">
                                    ${booking.sessionPrice}
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs font-medium">
                                    Free
                                  </Badge>
                                )}
                              </div>
                            </div>

                            {/* Details Row */}
                            <div className="space-y-2 mb-4">
                              <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                                  <span className="text-muted-foreground">
                                    Court {booking.courtNumbers.join(", ")}
                                  </span>
                                </div>
                                
                                {booking.maxPlayers && (
                                  <div className="flex items-center gap-1.5">
                                    <Users className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                                    <span className="text-muted-foreground">
                                      {booking.registrationCount} / {booking.maxPlayers}
                                    </span>
                                    {booking.spotsAvailable !== null && (
                                      <Badge 
                                        variant={booking.spotsAvailable > 0 ? "outline" : "destructive"}
                                        className="text-xs ml-1"
                                      >
                                        {booking.spotsAvailable > 0 
                                          ? `${booking.spotsAvailable} left`
                                          : "Full"
                                        }
                                      </Badge>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Button */}
                            <Button
                              onClick={() => handleRegister(booking.id)}
                              disabled={
                                booking.isPlayerRegistered ||
                                registering === booking.id ||
                                (booking.isFull && !booking.allowWaitlist)
                              }
                              className="w-full h-11 text-sm font-medium"
                              variant={
                                booking.isPlayerRegistered 
                                  ? "secondary" 
                                  : booking.isFull && booking.allowWaitlist 
                                  ? "outline" 
                                  : "default"
                              }
                              data-testid={`button-register-${booking.id}`}
                            >
                              {booking.isPlayerRegistered
                                ? "Registered"
                                : registering === booking.id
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
    </div>
  );
}