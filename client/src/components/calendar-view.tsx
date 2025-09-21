import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Edit, Plus } from "lucide-react";
import type { Booking } from "@shared/schema";
import { COURT_NUMBERS, FROM_TIME_SLOTS } from "@shared/schema";

const RENTAL_TYPE_COLORS = {
  "Court Rental": "bg-blue-200/20 border-blue-300 text-blue-800 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-200",
  "Beginners Clinic": "bg-green-200/20 border-green-300 text-green-800 dark:bg-green-900/20 dark:border-green-700 dark:text-green-200",
  "Private Coaching": "bg-purple-200/20 border-purple-300 text-purple-800 dark:bg-purple-900/20 dark:border-purple-700 dark:text-purple-200",
  "Open Play": "bg-orange-200/20 border-orange-300 text-orange-800 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-200"
};

interface CalendarViewProps {
  selectedDate: Date;
  onEditBooking?: (booking: Booking) => void;
  onAddBooking?: (court: string, time: string) => void;
}

export default function CalendarView({ selectedDate, onEditBooking, onAddBooking }: CalendarViewProps) {
  const dateString = format(selectedDate, "yyyy-MM-dd");

  const { data: allBookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings/by-date", dateString],
  });

  // Helper function to format time for display (converts 23:59 to 00:00)
  const formatTimeForDisplay = (time: string): string => {
    return time === "23:59" ? "00:00" : time;
  };

  // Filter out cancelled bookings from calendar view
  const bookings = allBookings.filter(booking => booking.status !== "cancelled");

  // Use time slots and courts from shared schema to ensure consistency
  const timeSlots = FROM_TIME_SLOTS;
  const courts = COURT_NUMBERS;

  // Create booking grid and merged cell information
  const bookingGrid = new Map<string, Booking>();
  const mergedCells = new Map<string, { booking: Booking; rowSpan: number; colSpan: number; isTopLeft: boolean }>();
  const skippedCells = new Set<string>();

  bookings.forEach(booking => {
    // Parse start and end times
    const [startHour] = booking.fromTime.split(':').map(Number);
    let endHour = booking.endTime.split(':').map(Number)[0];
    
    // Handle special case for 00:00 (treat as next day midnight for duration calculation)
    if (booking.endTime === "00:00") {
      endHour = 24;
    }
    
    const duration = endHour - startHour;
    
    // Get court indices for proper adjacency checking
    const courtIndices = booking.courtNumbers.map(court => courts.indexOf(court as any)).sort((a, b) => a - b);
    const minCourtIndex = courtIndices[0];
    const maxCourtIndex = courtIndices[courtIndices.length - 1];
    
    // Check if courts are adjacent (contiguous sequence)
    const isContiguousCourts = courtIndices.length === (maxCourtIndex - minCourtIndex + 1) &&
      courtIndices.every((index, i) => index === minCourtIndex + i);
    
    // Fill booking grid for all time slots and courts
    booking.courtNumbers.forEach(court => {
      for (let hour = startHour; hour < endHour; hour++) {
        const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
        const key = `${timeSlot}-${court}`;
        bookingGrid.set(key, booking);
      }
    });
    
    // Create merged cell only if courts are contiguous
    if (isContiguousCourts) {
      // Find the top-left cell (earliest time, leftmost court)
      const topLeftTimeSlot = `${startHour.toString().padStart(2, '0')}:00`;
      const topLeftCourt = courts[minCourtIndex];
      const topLeftKey = `${topLeftTimeSlot}-${topLeftCourt}`;
      
      // Mark the top-left cell as the merged cell
      mergedCells.set(topLeftKey, {
        booking,
        rowSpan: duration,
        colSpan: courtIndices.length,
        isTopLeft: true
      });
      
      // Mark all other cells in the rectangular area as skipped
      for (let hour = startHour; hour < endHour; hour++) {
        for (let courtIndex = minCourtIndex; courtIndex <= maxCourtIndex; courtIndex++) {
          const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
          const court = courts[courtIndex];
          const key = `${timeSlot}-${court}`;
          
          // Skip all cells except the top-left one
          if (key !== topLeftKey) {
            skippedCells.add(key);
          }
        }
      }
    } else {
      // For non-contiguous courts, create separate merged cells for each court
      booking.courtNumbers.forEach(court => {
        const firstTimeSlot = `${startHour.toString().padStart(2, '0')}:00`;
        const firstKey = `${firstTimeSlot}-${court}`;
        
        mergedCells.set(firstKey, {
          booking,
          rowSpan: duration,
          colSpan: 1,
          isTopLeft: true
        });
        
        // Mark subsequent time slots for this court as skipped
        for (let hour = startHour + 1; hour < endHour; hour++) {
          const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
          const key = `${timeSlot}-${court}`;
          skippedCells.add(key);
        }
      });
    }
  });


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
          <div className="min-w-[1200px]">
            {/* Enhanced table with better proportions */}
            <table className="w-full border-separate border-spacing-2">
              <thead>
                <tr>
                  <th className="h-12 w-24 text-center font-semibold text-sm bg-muted rounded-lg border-2 border-border/20 shadow-sm">
                    Time
                  </th>
                  {courts.map(court => (
                    <th
                      key={court}
                      className="h-12 w-40 text-center font-semibold text-sm bg-muted rounded-lg border-2 border-border/20 shadow-sm"
                      data-testid={`header-court-${court}`}
                    >
                      {court}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map(time => (
                  <tr key={time}>
                    {/* Enhanced time column */}
                    <td 
                      className="h-20 w-24 text-center text-sm font-semibold bg-muted/30 rounded-lg border-2 border-border/10 shadow-sm"
                      data-testid={`time-slot-${time}`}
                    >
                      {formatTimeForDisplay(time)}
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
                      const colSpan = mergedInfo ? mergedInfo.colSpan : 1;
                      
                      return (
                        <td
                          key={cellKey}
                          rowSpan={rowSpan}
                          colSpan={colSpan}
                          className={`h-20 w-40 border-2 rounded-lg p-2 text-xs transition-all duration-300 hover:border-primary/60 hover:shadow-md relative group ${
                            booking 
                              ? RENTAL_TYPE_COLORS[booking.rentalType as keyof typeof RENTAL_TYPE_COLORS] + " shadow-sm"
                              : "border-border/20 bg-background hover:bg-muted/30 hover:border-primary/30"
                          }`}
                          style={{
                            verticalAlign: 'top',
                            minHeight: '80px'
                          }}
                          data-testid={`cell-${time}-${court}`}
                        >
                          {booking ? (
                            <div className="h-full flex flex-col justify-between">
                              <div className="font-medium text-xs leading-tight">
                                {booking.rentalType}
                              </div>
                              <div className="text-xs leading-tight">
                                <div className="font-semibold">{booking.renterName}</div>
                                <div className="text-xs opacity-80">
                                  {booking.numberOfPlayers}p
                                </div>
                                {(rowSpan > 1 || colSpan > 1) && (
                                  <div className="text-xs opacity-60 mt-1">
                                    {formatTimeForDisplay(booking.fromTime)} - {formatTimeForDisplay(booking.endTime)}
                                  </div>
                                )}
                              </div>
                              {onEditBooking && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 h-auto absolute top-1 right-1"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditBooking(booking);
                                  }}
                                  data-testid={`button-edit-calendar-${booking.id}`}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          ) : (
                            // Empty cell with hover "+" button
                            <div className="h-full flex items-center justify-center">
                              {onAddBooking && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 h-auto"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddBooking(court, time);
                                  }}
                                  data-testid={`button-add-${time}-${court}`}
                                >
                                  <Plus className="h-4 w-4 text-muted-foreground hover:text-primary" />
                                </Button>
                              )}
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