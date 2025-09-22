import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { Eye, Home, Users, Plus, Pencil, Trash2 } from "lucide-react";
import { Link } from "wouter";

import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertOpenPlayPlayerSchema, updateOpenPlayPlayerSchema, PAYMENT_METHODS, BOOKED_IN_OPTIONS, PLAYER_STATUS_OPTIONS } from "@shared/schema";
import type { Booking, OpenPlayPlayer, InsertOpenPlayPlayer } from "@shared/schema";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

function OpenPlayManagementContent() {
  const { toast } = useToast();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isAddPlayerDialogOpen, setIsAddPlayerDialogOpen] = useState(false);
  const [isEditPlayerDialogOpen, setIsEditPlayerDialogOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<OpenPlayPlayer | null>(null);
  const [activeTab, setActiveTab] = useState("details");

  // Fetch all bookings
  const { data: allBookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings"],
  });

  // Fetch players for selected booking
  const { data: players = [], isLoading: isLoadingPlayers } = useQuery<OpenPlayPlayer[]>({
    queryKey: ["/api/open-play-players/booking", selectedBooking?.id],
    enabled: !!selectedBooking?.id,
  });

  // Fetch all Open Play players to calculate proper totals
  const { data: allOpenPlayPlayers = [] } = useQuery<OpenPlayPlayer[]>({
    queryKey: ["/api/open-play-players"],
  });

  // Filter for Open Play bookings only
  const openPlayBookings = allBookings.filter(booking => 
    booking.rentalType === "Open Play" && booking.status !== "cancelled"
  );

  // Helper function to calculate total amount from players for a specific booking
  const calculateBookingTotalFromPlayers = (bookingId: string): number => {
    return allOpenPlayPlayers
      .filter(player => player.bookingId === bookingId)
      .reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0);
  };

  // Calculate total revenue from all Open Play players' fees
  const totalRevenueFromPlayers = allOpenPlayPlayers
    .filter(player => openPlayBookings.some(booking => booking.id === player.bookingId))
    .reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0);

  // Add player form
  const addPlayerForm = useForm<InsertOpenPlayPlayer>({
    resolver: zodResolver(insertOpenPlayPlayerSchema),
    defaultValues: {
      bookingId: "",
      playerName: "",
      opFee: "",
      equipmentFee: "0", // Legacy field, kept for compatibility
      regularPaddleFee: "0",
      brandedPaddleFee: "0",
      lockerFee: "0",
      tshirtQty: 0,
      tshirtAmount: "0.00",
      ballQty: 0,
      ballAmount: "0.00",
      totalAmountPaid: "0",
      paymentMethod: "Cash",
      referenceNo: "",
      datePaid: new Date().toISOString().split('T')[0],
      bookedIn: "Reclub",
      status: "Ready",
    },
  });

  // Auto-calculate total amount paid when fees change
  const watchedOpFee = addPlayerForm.watch("opFee");
  const watchedRegularPaddleFee = addPlayerForm.watch("regularPaddleFee");
  const watchedBrandedPaddleFee = addPlayerForm.watch("brandedPaddleFee");
  const watchedLockerFee = addPlayerForm.watch("lockerFee");
  const watchedTshirtAmount = addPlayerForm.watch("tshirtAmount");
  const watchedBallAmount = addPlayerForm.watch("ballAmount");
  
  useEffect(() => {
    const opFee = parseFloat(watchedOpFee) || 0;
    const regularPaddleFee = parseFloat(watchedRegularPaddleFee) || 0;
    const brandedPaddleFee = parseFloat(watchedBrandedPaddleFee) || 0;
    const lockerFee = parseFloat(watchedLockerFee) || 0;
    const tshirtAmount = parseFloat(watchedTshirtAmount) || 0;
    const ballAmount = parseFloat(watchedBallAmount) || 0;
    const totalAmountPaid = (opFee + regularPaddleFee + brandedPaddleFee + lockerFee + tshirtAmount + ballAmount).toFixed(2);
    addPlayerForm.setValue("totalAmountPaid", totalAmountPaid);
  }, [watchedOpFee, watchedRegularPaddleFee, watchedBrandedPaddleFee, watchedLockerFee, watchedTshirtAmount, watchedBallAmount, addPlayerForm]);

  // Edit player form
  const editPlayerForm = useForm<InsertOpenPlayPlayer>({
    resolver: zodResolver(updateOpenPlayPlayerSchema),
    defaultValues: {
      bookingId: "",
      playerName: "",
      opFee: "",
      equipmentFee: "0", // Legacy field, kept for compatibility
      regularPaddleFee: "0",
      brandedPaddleFee: "0",
      lockerFee: "0",
      tshirtQty: 0,
      tshirtAmount: "0.00",
      ballQty: 0,
      ballAmount: "0.00",
      totalAmountPaid: "",
      paymentMethod: "Cash",
      referenceNo: "",
      datePaid: new Date().toISOString().split('T')[0],
      bookedIn: "Reclub",
      status: "Ready",
    },
  });

  // Mutations
  const createPlayerMutation = useMutation({
    mutationFn: (data: InsertOpenPlayPlayer) => apiRequest("POST", "/api/open-play-players", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", selectedBooking?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] }); // Invalidate all players for Total Revenue calculation
      setIsAddPlayerDialogOpen(false);
      addPlayerForm.reset();
      toast({
        title: "Player added",
        description: "Player has been successfully added to the Open Play session.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add player",
        variant: "destructive",
      });
    },
  });

  const updatePlayerMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertOpenPlayPlayer> }) => 
      apiRequest("PUT", `/api/open-play-players/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", selectedBooking?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] }); // Invalidate all players for Total Revenue calculation
      setIsEditPlayerDialogOpen(false);
      setSelectedPlayer(null);
      editPlayerForm.reset();
      toast({
        title: "Player updated",
        description: "Player details have been successfully updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update player",
        variant: "destructive",
      });
    },
  });

  const deletePlayerMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/open-play-players/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", selectedBooking?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] }); // Invalidate all players for Total Revenue calculation
      toast({
        title: "Player deleted",
        description: "Player has been successfully removed from the Open Play session.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete player",
        variant: "destructive",
      });
    },
  });

  const handleViewDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsDetailsDialogOpen(true);
  };

  const handleAddPlayer = () => {
    if (selectedBooking) {
      addPlayerForm.reset({
        bookingId: selectedBooking.id,
        playerName: "",
        opFee: "",
        equipmentFee: "0", // Legacy field
        regularPaddleFee: "0",
        brandedPaddleFee: "0",
        lockerFee: "0",
        tshirtQty: 0,
        tshirtAmount: "0.00",
        ballQty: 0,
        ballAmount: "0.00",
        totalAmountPaid: "0",
        paymentMethod: "Cash",
        referenceNo: "",
        datePaid: new Date().toISOString().split('T')[0],
        bookedIn: "Reclub",
      });
      setIsAddPlayerDialogOpen(true);
    }
  };

  const handleEditPlayer = (player: OpenPlayPlayer) => {
    setSelectedPlayer(player);
    editPlayerForm.reset({
      bookingId: player.bookingId,
      playerName: player.playerName,
      opFee: player.opFee,
      equipmentFee: player.equipmentFee || "0", // Legacy field
      regularPaddleFee: player.regularPaddleFee || "0",
      brandedPaddleFee: player.brandedPaddleFee || "0",
      lockerFee: player.lockerFee || "0",
      tshirtQty: player.tshirtQty || 0,
      tshirtAmount: player.tshirtAmount || "0.00",
      ballQty: player.ballQty || 0,
      ballAmount: player.ballAmount || "0.00",
      totalAmountPaid: player.totalAmountPaid,
      paymentMethod: player.paymentMethod,
      referenceNo: player.referenceNo || "",
      datePaid: player.datePaid,
      bookedIn: player.bookedIn || "Reclub",
      status: (player.status as "Ready" | "Resting" | "Waitlist" | "End-Game") || "Ready",
    });
    setIsEditPlayerDialogOpen(true);
  };

  const handleDeletePlayer = (playerId: string) => {
    deletePlayerMutation.mutate(playerId);
  };

  const onAddPlayer = (data: InsertOpenPlayPlayer) => {
    createPlayerMutation.mutate(data);
  };

  const onEditPlayer = (data: InsertOpenPlayPlayer) => {
    if (!selectedPlayer) return;
    
    // Calculate total amount paid from OP fee and all additional fees
    const opFee = parseFloat(data.opFee) || 0;
    const regularPaddleFee = parseFloat(data.regularPaddleFee) || 0;
    const brandedPaddleFee = parseFloat(data.brandedPaddleFee) || 0;
    const lockerFee = parseFloat(data.lockerFee) || 0;
    const tshirtAmount = parseFloat(data.tshirtAmount) || 0;
    const ballAmount = parseFloat(data.ballAmount) || 0;
    const totalAmountPaid = (opFee + regularPaddleFee + brandedPaddleFee + lockerFee + tshirtAmount + ballAmount).toFixed(2);
    
    updatePlayerMutation.mutate({
      id: selectedPlayer.id,
      data: {
        ...data,
        totalAmountPaid,
      },
    });
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-green-500 hover:bg-green-600";
      case "Pending":
        return "bg-yellow-500 hover:bg-yellow-600";
      case "Partial":
        return "bg-orange-500 hover:bg-orange-600";
      default:
        return "bg-gray-500 hover:bg-gray-600";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading Open Play bookings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Open Play Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage Open Play bookings and player details
          </p>
        </div>
        <Button asChild variant="outline" data-testid="button-back-home">
          <Link href="/">
            <Home className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="details" data-testid="tab-details-participants">
            Details & Participants
          </TabsTrigger>
          <TabsTrigger value="queue" data-testid="tab-queue-management">
            Queue Management
          </TabsTrigger>
        </TabsList>

        {/* Details & Participants Tab */}
        <TabsContent value="details" className="space-y-6">{/* moved existing content here */}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Open Play Bookings</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-bookings">{openPlayBookings.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-revenue">
              ₱{totalRevenueFromPlayers.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Bookings</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-paid-bookings">
              {openPlayBookings.filter(b => b.paymentStatus === "Paid").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-pending-payments">
              {openPlayBookings.filter(b => b.paymentStatus === "Pending" || b.paymentStatus === "Partial").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Open Play Bookings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Open Play Bookings</CardTitle>
          <CardDescription>
            All Open Play bookings. Click on a booking to manage player details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {openPlayBookings.length === 0 ? (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Open Play Bookings</h3>
              <p className="text-muted-foreground">
                There are currently no Open Play bookings in the system.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Courts</TableHead>
                  <TableHead>Renter</TableHead>
                  <TableHead>Players</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Payment Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {openPlayBookings.map((booking) => (
                  <TableRow key={booking.id}>
                    <TableCell data-testid={`text-booking-date-${booking.id}`}>
                      {format(new Date(booking.date), "MMM dd, yyyy")}
                    </TableCell>
                    <TableCell data-testid={`text-booking-time-${booking.id}`}>
                      {booking.fromTime} - {booking.endTime}
                    </TableCell>
                    <TableCell data-testid={`text-booking-courts-${booking.id}`}>
                      {booking.courtNumbers.join(", ")}
                    </TableCell>
                    <TableCell data-testid={`text-booking-renter-${booking.id}`}>
                      {booking.renterName}
                    </TableCell>
                    <TableCell data-testid={`text-booking-players-${booking.id}`}>
                      {booking.numberOfPlayers}
                    </TableCell>
                    <TableCell data-testid={`text-booking-amount-${booking.id}`}>
                      ₱{calculateBookingTotalFromPlayers(booking.id).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getPaymentStatusColor(booking.paymentStatus)} data-testid={`badge-payment-status-${booking.id}`}>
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

      {/* Details Dialog with Player Management */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Open Play Details</DialogTitle>
            <DialogDescription>
              Booking details and player management for {selectedBooking?.renterName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Booking Details */}
            {selectedBooking && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <label className="text-sm font-medium">Date:</label>
                  <p>{format(new Date(selectedBooking.date), "MMMM dd, yyyy")}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Time:</label>
                  <p>{selectedBooking.fromTime} - {selectedBooking.endTime}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Courts:</label>
                  <p>{selectedBooking.courtNumbers.join(", ")}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Total Amount:</label>
                  <p>₱{players.reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0).toFixed(2)}</p>
                </div>
              </div>
            )}

            {/* Player Management Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Player Management</h3>
                <Button onClick={handleAddPlayer} data-testid="button-add-player">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Player
                </Button>
              </div>

              {isLoadingPlayers ? (
                <div className="text-center py-4">Loading players...</div>
              ) : players.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="mx-auto h-8 w-8 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No players added yet. Click "Add Player" to get started.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player Name</TableHead>
                      <TableHead>OP Fee</TableHead>
                      <TableHead>Regular Paddle</TableHead>
                      <TableHead>Branded Paddle</TableHead>
                      <TableHead>Locker</TableHead>
                      <TableHead>Total Amount Paid</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Date Paid</TableHead>
                      <TableHead>Booked in</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {players.map((player) => (
                      <TableRow key={player.id}>
                        <TableCell data-testid={`text-player-name-${player.id}`}>
                          {player.playerName}
                        </TableCell>
                        <TableCell data-testid={`text-player-op-fee-${player.id}`}>
                          ₱{parseFloat(player.opFee).toFixed(2)}
                        </TableCell>
                        <TableCell data-testid={`text-player-regular-paddle-fee-${player.id}`}>
                          ₱{parseFloat(player.regularPaddleFee || "0").toFixed(2)}
                        </TableCell>
                        <TableCell data-testid={`text-player-branded-paddle-fee-${player.id}`}>
                          ₱{parseFloat(player.brandedPaddleFee || "0").toFixed(2)}
                        </TableCell>
                        <TableCell data-testid={`text-player-locker-fee-${player.id}`}>
                          ₱{parseFloat(player.lockerFee || "0").toFixed(2)}
                        </TableCell>
                        <TableCell data-testid={`text-player-total-amount-${player.id}`}>
                          ₱{parseFloat(player.totalAmountPaid).toFixed(2)}
                        </TableCell>
                        <TableCell data-testid={`text-player-payment-method-${player.id}`}>
                          {player.paymentMethod}
                        </TableCell>
                        <TableCell data-testid={`text-player-date-paid-${player.id}`}>
                          {format(new Date(player.datePaid), "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell data-testid={`text-player-booked-in-${player.id}`}>
                          {player.bookedIn || "Reclub"}
                        </TableCell>
                        <TableCell data-testid={`text-player-status-${player.id}`}>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            player.status === 'Ready' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            player.status === 'Resting' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            player.status === 'Waitlist' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                            player.status === 'End-Game' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {player.status || 'Ready'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditPlayer(player)}
                              data-testid={`button-edit-player-${player.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  data-testid={`button-delete-player-${player.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Player</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete {player.playerName}? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeletePlayer(player.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Player Dialog */}
      <Dialog open={isAddPlayerDialogOpen} onOpenChange={setIsAddPlayerDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Player</DialogTitle>
            <DialogDescription>Add a new player to this Open Play session.</DialogDescription>
          </DialogHeader>
          <Form {...addPlayerForm}>
            <form onSubmit={addPlayerForm.handleSubmit(onAddPlayer)} className="space-y-6">
              {/* Player Information Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <h3 className="text-lg font-semibold text-foreground">Player Information</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={addPlayerForm.control}
                    name="playerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Player Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter player name" {...field} data-testid="input-add-player-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addPlayerForm.control}
                    name="opFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>OP Fee (PHP)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-op-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={addPlayerForm.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Player Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-add-player-status">
                              <SelectValue placeholder="Select player status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PLAYER_STATUS_OPTIONS.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Equipment Rentals Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <h3 className="text-lg font-semibold text-foreground">Equipment Rentals</h3>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={addPlayerForm.control}
                    name="regularPaddleFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Regular Paddle (PHP)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-regular-paddle-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addPlayerForm.control}
                    name="brandedPaddleFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Branded Paddle (PHP)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-branded-paddle-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addPlayerForm.control}
                    name="lockerFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Locker (PHP)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-locker-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Add-ons Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <h3 className="text-lg font-semibold text-foreground">Add-ons</h3>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="text-md font-medium text-muted-foreground">T-shirts</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={addPlayerForm.control}
                        name="tshirtQty"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                placeholder="0"
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                data-testid="input-add-tshirt-qty" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={addPlayerForm.control}
                        name="tshirtAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Amount (PHP)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-tshirt-amount" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-md font-medium text-muted-foreground">Balls</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={addPlayerForm.control}
                        name="ballQty"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                placeholder="0"
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                data-testid="input-add-ball-qty" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={addPlayerForm.control}
                        name="ballAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Amount (PHP)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-add-ball-amount" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
              {/* Payment Information Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <h3 className="text-lg font-semibold text-foreground">Payment Information</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={addPlayerForm.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Method</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-add-payment-method">
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PAYMENT_METHODS.map((method) => (
                              <SelectItem key={method} value={method}>
                                {method}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={addPlayerForm.control}
                    name="datePaid"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date Paid</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-add-date-paid" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {addPlayerForm.watch("paymentMethod") === "Gcash" && (
                    <FormField
                      control={addPlayerForm.control}
                      name="referenceNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter Gcash reference number" {...field} data-testid="input-add-reference-no" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <FormField
                    control={addPlayerForm.control}
                    name="bookedIn"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Booked in</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-add-booked-in">
                              <SelectValue placeholder="Select booking type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {BOOKED_IN_OPTIONS.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Total Amount Display */}
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-primary">Total Amount to Pay:</h3>
                  <div className="text-2xl font-bold text-primary">
                    PHP {addPlayerForm.watch("totalAmountPaid") || "0.00"}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  Auto-calculated from OP Fee + Equipment + Add-ons
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddPlayerDialogOpen(false)}
                  data-testid="button-cancel-add-player"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createPlayerMutation.isPending}
                  data-testid="button-save-add-player"
                >
                  {createPlayerMutation.isPending ? "Adding..." : "Add Player"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Player Dialog */}
      <Dialog open={isEditPlayerDialogOpen} onOpenChange={setIsEditPlayerDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Player</DialogTitle>
            <DialogDescription>Update player details for this Open Play session.</DialogDescription>
          </DialogHeader>
          <Form {...editPlayerForm}>
            <form onSubmit={editPlayerForm.handleSubmit(onEditPlayer)} className="space-y-4">
              <FormField
                control={editPlayerForm.control}
                name="playerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Player Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter player name" {...field} data-testid="input-edit-player-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlayerForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Player Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-player-status">
                          <SelectValue placeholder="Select player status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PLAYER_STATUS_OPTIONS.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editPlayerForm.control}
                  name="opFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>OP Fee</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-op-fee" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={editPlayerForm.control}
                    name="regularPaddleFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Regular Paddle</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-regular-paddle-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editPlayerForm.control}
                    name="brandedPaddleFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Branded Paddle</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-branded-paddle-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editPlayerForm.control}
                    name="lockerFee"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Locker</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-locker-fee" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Add-ons Section */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold">Add-ons</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <h5 className="text-sm font-medium text-muted-foreground">T-shirts</h5>
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          control={editPlayerForm.control}
                          name="tshirtQty"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  placeholder="0"
                                  {...field} 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-edit-tshirt-qty" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={editPlayerForm.control}
                          name="tshirtAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Amount</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-tshirt-amount" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h5 className="text-sm font-medium text-muted-foreground">Balls</h5>
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          control={editPlayerForm.control}
                          name="ballQty"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  placeholder="0"
                                  {...field} 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-edit-ball-qty" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={editPlayerForm.control}
                          name="ballAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Amount</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="input-edit-ball-amount" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <FormField
                control={editPlayerForm.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-payment-method">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PAYMENT_METHODS.map((method) => (
                          <SelectItem key={method} value={method}>
                            {method}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {editPlayerForm.watch("paymentMethod") === "Gcash" && (
                <FormField
                  control={editPlayerForm.control}
                  name="referenceNo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reference Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter Gcash reference number" {...field} data-testid="input-edit-reference-no" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={editPlayerForm.control}
                name="datePaid"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date Paid</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} data-testid="input-edit-date-paid" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlayerForm.control}
                name="bookedIn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Booked in</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-booked-in">
                          <SelectValue placeholder="Select booking type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {BOOKED_IN_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditPlayerDialogOpen(false)}
                  data-testid="button-cancel-edit-player"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updatePlayerMutation.isPending}
                  data-testid="button-save-edit-player"
                >
                  {updatePlayerMutation.isPending ? "Updating..." : "Update Player"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
        </TabsContent>

        {/* Queue Management Tab */}
        <TabsContent value="queue" className="space-y-6">
          <QueueManagementInterface />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Queue Management Interface Component
function QueueManagementInterface() {
  const { toast } = useToast();

  // For demo purposes, let's use mock data
  // In real implementation, this would come from the actual players query
  const mockPlayers = {
    Ready: [
      { id: "1", playerName: "Anna Marie Paredes", status: "Ready", opFee: "200.00" },
      { id: "2", playerName: "John Smith", status: "Ready", opFee: "180.00" },
    ],
    Resting: [
      { id: "3", playerName: "Mike Johnson", status: "Resting", opFee: "150.00" },
    ],
    Waitlist: [
      { id: "4", playerName: "Sarah Wilson", status: "Waitlist", opFee: "175.00" },
      { id: "5", playerName: "Tom Brown", status: "Waitlist", opFee: "200.00" },
    ],
    "End-Game": [
      { id: "6", playerName: "Lisa Davis", status: "End-Game", opFee: "160.00" },
    ]
  };

  const courts = ["Court 1", "Court 2", "Court 3"];

  return (
    <div className="space-y-6">
      {/* Queue Management Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Queue Management</span>
            <Button variant="outline" size="sm">
              Show All Courts
            </Button>
          </CardTitle>
          <CardDescription>
            Manage player queues and assign players to courts via drag and drop
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Main Queue Interface */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Side - Player Queues */}
        <div className="col-span-8">
          <Tabs defaultValue="Ready" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              {PLAYER_STATUS_OPTIONS.map((status) => (
                <TabsTrigger key={status} value={status} className="relative">
                  {status} ({mockPlayers[status as keyof typeof mockPlayers]?.length || 0})
                </TabsTrigger>
              ))}
            </TabsList>

            {PLAYER_STATUS_OPTIONS.map((status) => (
              <TabsContent key={status} value={status} className="space-y-4">
                <div className="space-y-2">
                  {/* Search */}
                  <div className="flex items-center space-x-2 mb-4">
                    <Input
                      placeholder="Search by name, email..."
                      className="max-w-sm"
                    />
                  </div>

                  {/* Player List */}
                  <div className="space-y-2">
                    {(mockPlayers[status as keyof typeof mockPlayers] || []).map((player) => (
                      <Card key={player.id} className="p-4 hover-elevate cursor-grab">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                              <Users className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{player.playerName}</p>
                              <p className="text-sm text-muted-foreground">
                                OP Fee: ₱{player.opFee}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline">
                            {status}
                          </Badge>
                        </div>
                      </Card>
                    ))}
                    {(mockPlayers[status as keyof typeof mockPlayers] || []).length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        No players in {status} status
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Right Side - Courts */}
        <div className="col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Courts</CardTitle>
              <CardDescription>Drag players here to assign them to courts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {courts.map((court, index) => (
                <Card key={court} className="border-2 border-dashed border-muted-foreground/25 p-6">
                  <div className="text-center">
                    <h3 className="font-bold text-lg mb-2">{court}</h3>
                    {index === 0 ? (
                      <div className="space-y-2">
                        <Badge className="bg-blue-100 text-blue-800">Scheduled</Badge>
                        <p className="text-sm">ID: 1</p>
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <div className="text-center p-2 bg-orange-50 rounded">
                            <p className="text-xs font-medium">Team A</p>
                            <p className="text-xs">Intermediate</p>
                          </div>
                          <div className="text-center p-2 bg-orange-50 rounded">
                            <p className="text-xs font-medium">Team B</p>
                            <p className="text-xs">Intermediate</p>
                          </div>
                        </div>
                        <div className="flex justify-between mt-3">
                          <Button size="sm" variant="outline">Clear Players</Button>
                          <Button size="sm" variant="outline">Auto Match</Button>
                        </div>
                        <div className="flex justify-center space-x-2 mt-2">
                          <Button size="sm">Show on Screen</Button>
                          <Button size="sm" variant="outline">START GAME</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8">
                        <p className="text-muted-foreground">Drop players here</p>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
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