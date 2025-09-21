import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import type { Booking } from "@shared/schema";
import { COURT_NUMBERS, TIME_SLOTS } from "@shared/schema";

const RENTAL_TYPE_COLORS = {
  "Court Rental": "bg-green-200/20 border-green-300 text-green-800 dark:bg-green-900/20 dark:border-green-700 dark:text-green-200",
  "Beginners Clinic": "bg-orange-200/20 border-orange-300 text-orange-800 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-200",
  "Private Coaching": "bg-purple-200/20 border-purple-300 text-purple-800 dark:bg-purple-900/20 dark:border-purple-700 dark:text-purple-200",
  "Open Play": "bg-cyan-200/20 border-cyan-300 text-cyan-800 dark:bg-cyan-900/20 dark:border-cyan-700 dark:text-cyan-200"
};

interface CalendarViewProps {
  selectedDate: Date;
}

export default function CalendarView({ selectedDate }: CalendarViewProps) {
  const dateString = format(selectedDate, "yyyy-MM-dd");

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings/by-date", dateString],
  });

  // Create a map of bookings by time and court, covering all hours in the booking duration
  const bookingGrid = new Map<string, Booking>();
  bookings.forEach(booking => {
    // Parse start and end times
    const [startHour] = booking.fromTime.split(':').map(Number);
    const [endHour] = booking.endTime.split(':').map(Number);
    
    // Mark all hours from start to end (exclusive) for each court
    booking.courtNumbers.forEach(court => {
      for (let hour = startHour; hour < endHour; hour++) {
        const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
        const key = `${timeSlot}-${court}`;
        bookingGrid.set(key, booking);
      }
    });
  });

  // Use time slots from shared schema to ensure consistency
  const timeSlots = TIME_SLOTS;

  const courts = COURT_NUMBERS;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Calendar View</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading calendar...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Calendar View
          <div className="text-sm font-normal text-muted-foreground">
            {format(selectedDate, "EEEE, MMMM dd, yyyy")}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Header with court numbers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              <div className="h-10 flex items-center justify-center font-medium text-sm bg-muted rounded">
                Time
              </div>
              {courts.map(court => (
                <div
                  key={court}
                  className="h-10 flex items-center justify-center font-medium text-sm bg-muted rounded"
                  data-testid={`header-court-${court}`}
                >
                  {court}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="space-y-1">
              {timeSlots.map(time => (
                <div key={time} className="grid grid-cols-7 gap-1">
                  {/* Time column */}
                  <div 
                    className="h-16 flex items-center justify-center text-xs font-medium bg-muted/50 rounded"
                    data-testid={`time-slot-${time}`}
                  >
                    {time}
                  </div>
                  
                  {/* Court columns */}
                  {courts.map(court => {
                    const booking = bookingGrid.get(`${time}-${court}`);
                    
                    return (
                      <div
                        key={`${time}-${court}`}
                        className={`h-16 border rounded-md p-1 text-xs transition-all hover:border-primary/50 ${
                          booking 
                            ? RENTAL_TYPE_COLORS[booking.rentalType as keyof typeof RENTAL_TYPE_COLORS]
                            : "border-border bg-background hover:bg-muted/50"
                        }`}
                        data-testid={`cell-${time}-${court}`}
                      >
                        {booking && (
                          <div className="h-full flex flex-col justify-between">
                            <div className="font-medium text-xs leading-tight">
                              {booking.rentalType}
                            </div>
                            <div className="text-xs leading-tight">
                              <div className="font-semibold">{booking.renterName}</div>
                              <div className="text-xs opacity-80">
                                {booking.numberOfPlayers}p
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 pt-4 border-t">
          <div className="text-sm font-medium mb-2">Rental Types</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(RENTAL_TYPE_COLORS).map(([type, colorClass]) => (
              <div key={type} className="flex items-center gap-2">
                <div className={`w-4 h-4 rounded border ${colorClass}`} />
                <span className="text-xs">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}