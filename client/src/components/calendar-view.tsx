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

  // Create booking grid and merged cell information
  const bookingGrid = new Map<string, Booking>();
  const mergedCells = new Map<string, { booking: Booking; rowSpan: number; isFirstCell: boolean }>();
  const skippedCells = new Set<string>();

  bookings.forEach(booking => {
    // Parse start and end times
    const [startHour] = booking.fromTime.split(':').map(Number);
    const [endHour] = booking.endTime.split(':').map(Number);
    const duration = endHour - startHour;
    
    // Mark all hours from start to end (exclusive) for each court
    booking.courtNumbers.forEach(court => {
      for (let hour = startHour; hour < endHour; hour++) {
        const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
        const key = `${timeSlot}-${court}`;
        bookingGrid.set(key, booking);
        
        if (hour === startHour) {
          // First cell of the booking - mark for merging if multi-hour
          mergedCells.set(key, {
            booking,
            rowSpan: duration,
            isFirstCell: true
          });
        } else {
          // Subsequent cells - mark as skipped for rendering
          skippedCells.add(key);
        }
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
            <table className="w-full border-separate border-spacing-1 mb-2">
              <thead>
                <tr>
                  <th className="h-10 w-20 text-center font-medium text-sm bg-muted rounded border">
                    Time
                  </th>
                  {courts.map(court => (
                    <th
                      key={court}
                      className="h-10 text-center font-medium text-sm bg-muted rounded border"
                      data-testid={`header-court-${court}`}
                    >
                      {court}
                    </th>
                  ))}
                </tr>
              </thead>
            </table>

            {/* Calendar table with merged cells */}
            <table className="w-full border-separate border-spacing-1">
              <tbody>
                {timeSlots.map(time => (
                  <tr key={time}>
                    {/* Time column */}
                    <td 
                      className="h-16 w-20 text-center text-xs font-medium bg-muted/50 rounded border"
                      data-testid={`time-slot-${time}`}
                    >
                      {time}
                    </td>
                    
                    {/* Court columns */}
                    {courts.map(court => {
                      const cellKey = `${time}-${court}`;
                      
                      // Skip cells that are part of a merged cell (except the first one)
                      if (skippedCells.has(cellKey)) {
                        return null;
                      }
                      
                      const mergedInfo = mergedCells.get(cellKey);
                      const booking = bookingGrid.get(cellKey);
                      const rowSpan = mergedInfo ? mergedInfo.rowSpan : 1;
                      
                      return (
                        <td
                          key={cellKey}
                          rowSpan={rowSpan}
                          className={`border rounded-md p-1 text-xs transition-all hover:border-primary/50 ${
                            booking 
                              ? RENTAL_TYPE_COLORS[booking.rentalType as keyof typeof RENTAL_TYPE_COLORS]
                              : "border-border bg-background hover:bg-muted/50"
                          }`}
                          style={{
                            height: `${rowSpan * 4.25}rem`, // 4rem base height + 0.25rem gap
                            minHeight: `${rowSpan * 4.25}rem`,
                            verticalAlign: 'top'
                          }}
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
                                {rowSpan > 1 && (
                                  <div className="text-xs opacity-60 mt-1">
                                    {booking.fromTime} - {booking.endTime}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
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