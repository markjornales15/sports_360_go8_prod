import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Plus, Clock, Users, DollarSign, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import type { Booking } from "@shared/schema";
import CalendarView from "@/components/calendar-view";
import logoUrl from "@assets/TPG_1758442491678.jpg";

const RENTAL_TYPE_COLORS = {
  "Court Rental": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "Beginners Clinic": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200", 
  "Private Coaching": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  "Open Play": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200"
};

const PAYMENT_STATUS_COLORS = {
  "Paid": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "Pending": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  "Partial": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
};

export default function Home() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateString = format(selectedDate, "yyyy-MM-dd");

  const { data: selectedDateBookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings/by-date", dateString],
  });

  const { data: allBookings = [] } = useQuery<Booking[]>({
    queryKey: ["/api/bookings"],
  });

  // Calculate stats
  const totalBookings = allBookings.length;
  const selectedDateRevenue = selectedDateBookings.reduce((sum: number, booking: Booking) => 
    sum + parseFloat(booking.totalRentalFee) + parseFloat(booking.totalEntranceFee), 0
  );
  const pendingPayments = allBookings.filter((booking: Booking) => 
    booking.paymentStatus === "Pending" || booking.paymentStatus === "Partial"
  ).length;

  const goToPreviousDay = () => {
    setSelectedDate(prev => subDays(prev, 1));
  };

  const goToNextDay = () => {
    setSelectedDate(prev => addDays(prev, 1));
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <img 
              src={logoUrl} 
              alt="The Pickle Ground Logo" 
              className="h-20 w-auto"
              data-testid="img-logo"
            />
            <div>
              <h1 className="text-3xl font-bold text-foreground">Court Rental Dashboard</h1>
              <p className="text-muted-foreground">Manage your court bookings and track revenue</p>
            </div>
          </div>
          <Button 
            className="gap-2" 
            data-testid="button-new-booking"
          >
            <Plus className="h-4 w-4" />
            New Booking
          </Button>
        </div>

        {/* Date Navigation */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToPreviousDay}
                  data-testid="button-previous-day"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="text-center">
                  <h2 className="text-xl font-semibold" data-testid="text-selected-date">
                    {format(selectedDate, "EEEE, MMMM dd, yyyy")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {selectedDateBookings.length} booking{selectedDateBookings.length !== 1 ? 's' : ''} scheduled
                  </p>
                </div>
                
                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToNextDay}
                  data-testid="button-next-day"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              
              <Button
                variant="outline"
                onClick={goToToday}
                className="gap-2"
                data-testid="button-today"
              >
                <CalendarDays className="h-4 w-4" />
                Today
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-bookings">{totalBookings}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Selected Date Bookings</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-selected-date-bookings">{selectedDateBookings.length}</div>
              <p className="text-xs text-muted-foreground">{format(selectedDate, "MMM dd, yyyy")}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Selected Date Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-selected-date-revenue">₱{selectedDateRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Rental + entrance fees</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600" data-testid="text-pending-payments">{pendingPayments}</div>
              <p className="text-xs text-muted-foreground">Requires follow-up</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Dashboard and Calendar Views */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="dashboard" data-testid="tab-dashboard">
              Dashboard View
            </TabsTrigger>
            <TabsTrigger value="calendar" data-testid="tab-calendar">
              Calendar View
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {/* Bookings List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Selected Date Bookings
                </CardTitle>
                <CardDescription>
                  {format(selectedDate, "EEEE, MMMM dd, yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading bookings...</div>
                ) : selectedDateBookings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No bookings scheduled for this date
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDateBookings.map((booking: Booking) => (
                      <div 
                        key={booking.id} 
                        className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                        data-testid={`card-booking-${booking.id}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="text-sm font-medium">
                            {booking.fromTime} - {booking.endTime}
                          </div>
                          <Badge 
                            className={RENTAL_TYPE_COLORS[booking.rentalType as keyof typeof RENTAL_TYPE_COLORS]}
                            data-testid={`badge-rental-type-${booking.id}`}
                          >
                            {booking.rentalType}
                          </Badge>
                          <div className="text-sm text-muted-foreground">
                            Courts: {booking.courtNumbers.join(", ")}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="font-medium" data-testid={`text-renter-${booking.id}`}>
                              {booking.renterName}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {booking.numberOfPlayers} players
                            </div>
                          </div>
                          <Badge 
                            className={PAYMENT_STATUS_COLORS[booking.paymentStatus as keyof typeof PAYMENT_STATUS_COLORS]}
                            data-testid={`badge-payment-status-${booking.id}`}
                          >
                            {booking.paymentStatus}
                          </Badge>
                          <div className="text-right">
                            <div className="font-medium">₱{parseFloat(booking.totalRentalFee).toFixed(2)}</div>
                            <div className="text-xs text-muted-foreground">
                              +₱{parseFloat(booking.totalEntranceFee).toFixed(2)} entrance
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarView selectedDate={selectedDate} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}