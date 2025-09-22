import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Eye, Calendar, Users, DollarSign, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import type { Booking, OpenPlayPlayer } from "@shared/schema";

function OpenPlayManagementContent() {
  const [, setLocation] = useLocation();

  // Fetch all bookings
  const { data: allBookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings"],
  });

  // Fetch all Open Play players to calculate totals
  const { data: allOpenPlayPlayers = [] } = useQuery<OpenPlayPlayer[]>({
    queryKey: ["/api/open-play-players"],
  });

  // Filter for Open Play bookings only
  const openPlayBookings = allBookings.filter(booking => 
    booking.rentalType === "Open Play" && booking.status !== "cancelled"
  );

  // Calculate statistics
  const totalBookings = openPlayBookings.length;
  const totalRevenue = allOpenPlayPlayers
    .filter(player => openPlayBookings.some(booking => booking.id === player.bookingId))
    .reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0);

  const paidBookings = openPlayBookings.filter(booking => booking.paymentStatus === "Paid").length;
  const pendingBookings = openPlayBookings.filter(booking => booking.paymentStatus === "Pending").length;

  // Helper function to get player count for a booking
  const getPlayerCount = (bookingId: string): number => {
    return allOpenPlayPlayers.filter(player => player.bookingId === bookingId).length;
  };

  // Helper function to calculate booking revenue
  const getBookingRevenue = (bookingId: string): number => {
    return allOpenPlayPlayers
      .filter(player => player.bookingId === bookingId)
      .reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0);
  };

  // Handle navigation to details page
  const handleViewDetails = (booking: Booking) => {
    setLocation(`/open-play/${booking.id}`);
  };

  // Payment status badge styling
  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "Pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "Partial":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">Open Play Management</h2>
        <p className="text-muted-foreground">
          Manage Open Play bookings and player details
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Open Play Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBookings}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{totalRevenue.toFixed(2)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Sessions</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{paidBookings}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
            <Users className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingBookings}</div>
          </CardContent>
        </Card>
      </div>

      {/* Open Play Bookings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Open Play Sessions</CardTitle>
          <CardDescription>
            View and manage all Open Play booking sessions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading Open Play sessions...</p>
            </div>
          ) : openPlayBookings.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="mx-auto h-8 w-8 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No Open Play sessions found.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Courts</TableHead>
                  <TableHead>Organizer</TableHead>
                  <TableHead>Players</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Payment Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {openPlayBookings.map((booking) => (
                  <TableRow key={booking.id}>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="font-medium">
                          {format(new Date(booking.date), "MMM dd, yyyy")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {booking.fromTime} - {booking.endTime}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {booking.courtNumbers.join(", ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="font-medium">{booking.renterName}</p>
                        {booking.contactNumber && (
                          <p className="text-sm text-muted-foreground">
                            {booking.contactNumber}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{getPlayerCount(booking.id)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        ₱{getBookingRevenue(booking.id).toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPaymentStatusColor(booking.paymentStatus)}>
                        {booking.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(booking)}
                        data-testid={`button-view-details-${booking.id}`}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function OpenPlayManagement() {
  return (
    <ProtectedRoute>
      <OpenPlayManagementContent />
    </ProtectedRoute>
  );
}