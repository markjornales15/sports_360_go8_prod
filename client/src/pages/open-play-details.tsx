import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Calendar, Users, ArrowLeft } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Booking, OpenPlayPlayer, InsertOpenPlayPlayer } from "@shared/schema";
import { 
  insertOpenPlayPlayerSchema, 
  PLAYER_STATUS_OPTIONS,
  PLAYER_LEVELS,
  PAYMENT_METHODS,
  BOOKED_IN_OPTIONS,
  COURT_ASSIGNMENTS
} from "@shared/schema";
import { format } from "date-fns";

function OpenPlayDetailsContent() {
  const { toast } = useToast();
  const params = useParams();
  const [, setLocation] = useLocation();
  const bookingId = params.id;
  
  const [isAddPlayerDialogOpen, setIsAddPlayerDialogOpen] = useState(false);
  const [isEditPlayerDialogOpen, setIsEditPlayerDialogOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<OpenPlayPlayer | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  // Fetch the specific booking
  const { data: booking, isLoading: isLoadingBooking } = useQuery<Booking>({
    queryKey: ["/api/bookings", bookingId],
    enabled: !!bookingId,
  });

  // Fetch players for this booking
  const { data: players = [], isLoading: isLoadingPlayers } = useQuery<OpenPlayPlayer[]>({
    queryKey: ["/api/open-play-players/booking", bookingId],
    enabled: !!bookingId,
  });

  // Add player form
  const addPlayerForm = useForm<InsertOpenPlayPlayer>({
    resolver: zodResolver(insertOpenPlayPlayerSchema),
    defaultValues: {
      bookingId: "",
      playerName: "",
      level: "Intermediate",
      gamesPlayed: 0,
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

  // Edit player form
  const editPlayerForm = useForm<InsertOpenPlayPlayer>({
    resolver: zodResolver(insertOpenPlayPlayerSchema),
    defaultValues: {
      bookingId: "",
      playerName: "",
      level: "Intermediate",
      gamesPlayed: 0,
      opFee: "",
      equipmentFee: "0",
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

  // Update bookingId when it becomes available
  useEffect(() => {
    if (bookingId) {
      addPlayerForm.setValue("bookingId", bookingId);
      editPlayerForm.setValue("bookingId", bookingId);
    }
  }, [bookingId, addPlayerForm, editPlayerForm]);

  // Add Player mutation
  const addPlayerMutation = useMutation({
    mutationFn: async (data: InsertOpenPlayPlayer) => {
      const response = await apiRequest("POST", "/api/open-play-players", data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
      setIsAddPlayerDialogOpen(false);
      addPlayerForm.reset();
      toast({
        title: "Success",
        description: "Player added successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add player.",
        variant: "destructive",
      });
    },
  });

  // Update Player mutation
  const updatePlayerMutation = useMutation({
    mutationFn: async (data: InsertOpenPlayPlayer & { id: string }) => {
      const response = await apiRequest("PUT", `/api/open-play-players/${data.id}`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
      setIsEditPlayerDialogOpen(false);
      setSelectedPlayer(null);
      toast({
        title: "Success",
        description: "Player updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update player.",
        variant: "destructive",
      });
    },
  });

  // Status-only update mutation
  const updatePlayerStatusMutation = useMutation({
    mutationFn: async ({ playerId, status }: { playerId: string, status: string }) => {
      const response = await apiRequest("PUT", `/api/open-play-players/${playerId}`, { status });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update player status",
        variant: "destructive",
      });
    },
  });

  // Player status update handler
  const handlePlayerStatusUpdate = async (playerId: string, newStatus: string) => {
    await updatePlayerStatusMutation.mutateAsync({ playerId, status: newStatus });
  };

  // Delete Player mutation
  const deletePlayerMutation = useMutation({
    mutationFn: async (playerId: string) => {
      const response = await apiRequest("DELETE", `/api/open-play-players/${playerId}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
      queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
      toast({
        title: "Success",
        description: "Player deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete player.",
        variant: "destructive",
      });
    },
  });

  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "Ready":
        return "bg-green-100 text-green-800 hover:bg-green-200";
      case "Resting":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200";
      case "Waitlist":
        return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
      case "End-Game":
        return "bg-red-100 text-red-800 hover:bg-red-200";
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-200";
    }
  };

  const handleAddPlayer = () => {
    setIsAddPlayerDialogOpen(true);
    addPlayerForm.setValue("bookingId", bookingId || "");
  };

  const handleEditPlayer = (player: OpenPlayPlayer) => {
    setSelectedPlayer(player);
    
    // Set form values with proper status
    editPlayerForm.reset({
      bookingId: player.bookingId,
      playerName: player.playerName,
      level: (player.level || "Intermediate") as "Beginner" | "Intermediate" | "Advanced",
      gamesPlayed: player.gamesPlayed || 0,
      opFee: player.opFee,
      equipmentFee: player.equipmentFee,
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
      bookedIn: player.bookedIn,
      status: player.status as "Ready" | "Resting" | "Waitlist" | "End-Game",
    });
    
    setIsEditPlayerDialogOpen(true);
  };

  const onSubmitAddPlayer = addPlayerForm.handleSubmit((data) => {
    addPlayerMutation.mutate(data);
  });

  const onSubmitEditPlayer = editPlayerForm.handleSubmit((data) => {
    if (selectedPlayer) {
      updatePlayerMutation.mutate({ ...data, id: selectedPlayer.id });
    }
  });

  // Calculate auto-totals for add player form
  const calculateAddPlayerTotal = () => {
    const form = addPlayerForm.watch();
    const opFee = parseFloat(form.opFee || "0");
    const equipmentFee = parseFloat(form.equipmentFee || "0");
    const regularPaddleFee = parseFloat(form.regularPaddleFee || "0");
    const brandedPaddleFee = parseFloat(form.brandedPaddleFee || "0");
    const lockerFee = parseFloat(form.lockerFee || "0");
    const tshirtAmount = parseFloat(form.tshirtAmount || "0");
    const ballAmount = parseFloat(form.ballAmount || "0");
    
    const total = opFee + equipmentFee + regularPaddleFee + brandedPaddleFee + lockerFee + tshirtAmount + ballAmount;
    addPlayerForm.setValue("totalAmountPaid", total.toFixed(2));
  };

  // Calculate auto-totals for edit player form
  const calculateEditPlayerTotal = () => {
    const form = editPlayerForm.watch();
    const opFee = parseFloat(form.opFee || "0");
    const equipmentFee = parseFloat(form.equipmentFee || "0");
    const regularPaddleFee = parseFloat(form.regularPaddleFee || "0");
    const brandedPaddleFee = parseFloat(form.brandedPaddleFee || "0");
    const lockerFee = parseFloat(form.lockerFee || "0");
    const tshirtAmount = parseFloat(form.tshirtAmount || "0");
    const ballAmount = parseFloat(form.ballAmount || "0");
    
    const total = opFee + equipmentFee + regularPaddleFee + brandedPaddleFee + lockerFee + tshirtAmount + ballAmount;
    editPlayerForm.setValue("totalAmountPaid", total.toFixed(2));
  };

  if (isLoadingBooking || !booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading booking details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Back Button and Booking Details */}
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/open-play")}
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Open Play Management</span>
        </Button>
      </div>

      {/* Booking Info Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span>Open Play Session Details</span>
          </CardTitle>
          <CardDescription>
            {format(new Date(booking.date), "PPP")} • {booking.fromTime}-{booking.endTime} • {booking.courtNumbers.join(", ")} • {booking.renterName}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="details" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="details" data-testid="tab-details-participants">
            Details & Participants
          </TabsTrigger>
          <TabsTrigger value="queue" data-testid="tab-queue-management">
            Queue Management
          </TabsTrigger>
        </TabsList>

        {/* Details & Participants Tab */}
        <TabsContent value="details" className="space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Players</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{players.length}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ready Players</CardTitle>
                <Users className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {players.filter(p => p.status === "Ready").length}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Queue</CardTitle>
                <Users className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {players.filter(p => p.status === "Waitlist").length}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Session Revenue</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₱{players.reduce((sum, player) => sum + parseFloat(player.totalAmountPaid), 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Players Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Session Participants</CardTitle>
                <CardDescription>
                  Manage players for this Open Play session
                </CardDescription>
              </div>
              <Button onClick={handleAddPlayer} data-testid="button-add-player">
                Add Player
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player Name</TableHead>
                    <TableHead>OP Fee</TableHead>
                    <TableHead>Add-ons</TableHead>
                    <TableHead>Total Paid</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingPlayers ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">
                        Loading players...
                      </TableCell>
                    </TableRow>
                  ) : players.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">
                        No players found for this session
                      </TableCell>
                    </TableRow>
                  ) : (
                    players.map((player) => (
                      <TableRow key={player.id}>
                        <TableCell className="font-medium">{player.playerName}</TableCell>
                        <TableCell>₱{parseFloat(player.opFee).toFixed(2)}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {player.tshirtQty > 0 && <div>T-shirt: {player.tshirtQty}</div>}
                            {player.ballQty > 0 && <div>Balls: {player.ballQty}</div>}
                            {parseFloat(player.regularPaddleFee) > 0 && <div>Regular Paddle</div>}
                            {parseFloat(player.brandedPaddleFee) > 0 && <div>Branded Paddle</div>}
                            {parseFloat(player.lockerFee) > 0 && <div>Locker</div>}
                          </div>
                        </TableCell>
                        <TableCell>₱{parseFloat(player.totalAmountPaid).toFixed(2)}</TableCell>
                        <TableCell>{player.paymentMethod}</TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(player.status)}>
                            {player.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditPlayer(player)}
                              data-testid={`button-edit-player-${player.id}`}
                            >
                              Edit
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  data-testid={`button-delete-player-${player.id}`}
                                >
                                  Delete
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the player "{player.playerName}" from this Open Play session.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => deletePlayerMutation.mutate(player.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete Player
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Add Player Dialog */}
          <Dialog open={isAddPlayerDialogOpen} onOpenChange={setIsAddPlayerDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Player to Session</DialogTitle>
              </DialogHeader>
              <Form {...addPlayerForm}>
                <form onSubmit={onSubmitAddPlayer} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      name="level"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skill Level</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select skill level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PLAYER_LEVELS.map((level) => (
                                <SelectItem key={level} value={level}>
                                  {level}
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
                      name="gamesPlayed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Games Played</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(parseInt(e.target.value) || 0);
                              }}
                              data-testid="input-add-games-played"
                            />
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
                          <FormLabel>OP Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
                              data-testid="input-add-op-fee"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="regularPaddleFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Paddle Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
                            />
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
                          <FormLabel>Branded Paddle Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
                            />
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
                          <FormLabel>Locker Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="tshirtQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>T-shirt Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                const qty = parseInt(e.target.value) || 0;
                                field.onChange(qty);
                                addPlayerForm.setValue("tshirtAmount", (qty * 300).toFixed(2));
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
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
                          <FormLabel>T-shirt Amount (₱300 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="ballQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ball Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                const qty = parseInt(e.target.value) || 0;
                                field.onChange(qty);
                                addPlayerForm.setValue("ballAmount", (qty * 150).toFixed(2));
                                setTimeout(calculateAddPlayerTotal, 0);
                              }}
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
                          <FormLabel>Ball Amount (₱150 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="totalAmountPaid"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Amount Paid</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                              className="bg-muted"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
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
                      name="referenceNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference No.</FormLabel>
                          <FormControl>
                            <Input placeholder="Reference number (if applicable)" {...field} />
                          </FormControl>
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
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={addPlayerForm.control}
                      name="bookedIn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Booked In</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select booked in option" />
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
                    <FormField
                      control={addPlayerForm.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Player Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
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
                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddPlayerDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={addPlayerMutation.isPending} data-testid="button-submit-add-player">
                      {addPlayerMutation.isPending ? "Adding..." : "Add Player"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          {/* Edit Player Dialog */}
          <Dialog open={isEditPlayerDialogOpen} onOpenChange={setIsEditPlayerDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Player</DialogTitle>
              </DialogHeader>
              <Form {...editPlayerForm}>
                <form onSubmit={onSubmitEditPlayer} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      name="level"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skill Level</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select skill level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PLAYER_LEVELS.map((level) => (
                                <SelectItem key={level} value={level}>
                                  {level}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="gamesPlayed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Games Played</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(parseInt(e.target.value) || 0);
                              }}
                              data-testid="input-edit-games-played"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="opFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>OP Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="regularPaddleFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Paddle Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
                            />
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
                          <FormLabel>Branded Paddle Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
                            />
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
                          <FormLabel>Locker Fee</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="tshirtQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>T-shirt Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                const qty = parseInt(e.target.value) || 0;
                                field.onChange(qty);
                                editPlayerForm.setValue("tshirtAmount", (qty * 300).toFixed(2));
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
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
                          <FormLabel>T-shirt Amount (₱300 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="ballQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ball Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0" 
                              {...field}
                              onChange={(e) => {
                                const qty = parseInt(e.target.value) || 0;
                                field.onChange(qty);
                                editPlayerForm.setValue("ballAmount", (qty * 150).toFixed(2));
                                setTimeout(calculateEditPlayerTotal, 0);
                              }}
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
                          <FormLabel>Ball Amount (₱150 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="totalAmountPaid"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Amount Paid</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              readOnly
                              className="bg-muted"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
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
                      control={editPlayerForm.control}
                      name="referenceNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference No.</FormLabel>
                          <FormControl>
                            <Input placeholder="Reference number (if applicable)" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editPlayerForm.control}
                      name="datePaid"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date Paid</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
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
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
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
                    <FormField
                      control={editPlayerForm.control}
                      name="bookedIn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Booked In</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select booked in option" />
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
          {/* Calculate player status groups with proper filtering to prevent duplication */}
          {(() => {
            const playersByStatus = {
              Ready: players.filter(p => p.status === "Ready")
                            .sort((a, b) => {
                              // Queue position-based sorting: Sort by queue_position (ascending), then by name for consistency
                              const posA = a.queuePosition;
                              const posB = b.queuePosition;
                              
                              // Both have positions
                              if (posA !== null && posA !== undefined && posB !== null && posB !== undefined) {
                                if (posA !== posB) return posA - posB;
                                // Tie-breaker: use player name for stable sorting
                                return a.playerName.localeCompare(b.playerName);
                              }
                              
                              // Only A has position (A comes first)
                              if (posA !== null && posA !== undefined) return -1;
                              
                              // Only B has position (B comes first)
                              if (posB !== null && posB !== undefined) return 1;
                              
                              // Neither has position - sort by name for stability
                              return a.playerName.localeCompare(b.playerName);
                            }),
              Resting: players.filter(p => p.status === "Resting"), 
              Waitlist: players.filter(p => p.status === "Waitlist"),
              "End-Game": players.filter(p => p.status === "End-Game"),
              Picked: players.filter(p => p.status === "Picked"),
              "In-Game": players.filter(p => p.status === "In-Game")
            };
            
            // Court names array for the interface
            const courts = COURT_ASSIGNMENTS;
            
            // Drag and drop handlers
            const handleDragOver = (e: React.DragEvent, courtName: string) => {
              e.preventDefault();
              setDragOver(courtName);
            };

            const handleDragLeave = () => {
              setDragOver(null);
            };

            const handleDrop = async (e: React.DragEvent, courtName: string) => {
              e.preventDefault();
              setDragOver(null);
              
              try {
                const playerData = JSON.parse(e.dataTransfer.getData("text/plain"));
                console.log(`Dropping player ${playerData.name} onto ${courtName}`);
                
                // ✅ FIXED: Check court capacity using same logic as UI display (only Picked/In-Game players)
                const activePlayersOnCourt = players.filter(p => 
                  (p.status === "Picked" || p.status === "In-Game") && p.courtAssignment === courtName
                );
                
                console.log(`🏓 DRAG CHECK for ${courtName}: Found ${activePlayersOnCourt.length} active players (Picked/In-Game)`);
                console.log(`  - Active player IDs:`, activePlayersOnCourt.map(p => p.id));
                
                if (activePlayersOnCourt.length >= 4) {
                  toast({
                    title: "Court Full",
                    description: `${courtName} already has 4 players assigned.`,
                    variant: "destructive",
                  });
                  return;
                }
                
                // Update player with new court assignment and status
                const updateData = {
                  status: "Picked",
                  courtAssignment: courtName,
                  queuePosition: playersByStatus.Ready.findIndex(p => p.id === playerData.id) // Save original position
                };
                
                console.log(`Updating dropped player ${playerData.name}:`, updateData);
                
                const response = await apiRequest("PUT", `/api/open-play-players/${playerData.id}`, updateData);
                console.log(`Drop update response for ${playerData.name}:`, response);
                
                // Force cache invalidation to refresh UI
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
                
                toast({
                  title: "Player Assigned",
                  description: `${playerData.name} assigned to ${courtName}.`,
                });
                
              } catch (error) {
                console.error('Drop Error:', error);
                toast({
                  title: "Assignment Failed",
                  description: "Failed to assign player to court. Please try again.",
                  variant: "destructive",
                });
              }
            };
            
            // ✅ COMPREHENSIVE AUTO MATCH FIX - Working with correct scope
            const handleAutoMatch = async (courtName: string) => {
              try {
                console.log(`🚀 AUTO MATCH: Starting for ${courtName} with ${playersByStatus.Ready.length} Ready players`);
                
                // Get available Ready players (exclude only those actively Picked/In-Game on other courts)
                const playersOnOtherCourts = players.filter(p => 
                  (p.status === "Picked" || p.status === "In-Game") && p.courtAssignment !== courtName
                ).map(p => p.id);
                
                const availablePlayers = playersByStatus.Ready.filter(p => 
                  !playersOnOtherCourts.includes(p.id) // Only exclude if actively playing elsewhere
                );
                
                console.log(`🎯 Available players for ${courtName}:`, availablePlayers.map(p => p.playerName));
                
                // 🚨 COMPREHENSIVE FIX: Instead of failing with < 2, implement smart fallback
                if (availablePlayers.length === 0) {
                  console.error(`❌ NO AVAILABLE PLAYERS for ${courtName}`);
                  toast({
                    title: "Auto Match Failed", 
                    description: "No ready players available (all may be assigned to other courts).",
                    variant: "destructive",
                  });
                  return;
                } else if (availablePlayers.length === 1) {
                  console.warn(`⚠️ ONLY 1 PLAYER AVAILABLE for ${courtName} - assigning anyway`);
                } else {
                  console.log(`✅ SUFFICIENT PLAYERS for ${courtName}: ${availablePlayers.length} available`);
                }
                
                // ✅ FIX: Count existing active players on target court
                const existingActivePlayersOnCourt = players.filter(p => 
                  (p.status === 'Picked' || p.status === 'In-Game') && 
                  p.courtAssignment === courtName
                );
                
                const playersNeeded = 4 - existingActivePlayersOnCourt.length;
                
                console.log(`🏓 COURT CAPACITY CHECK for ${courtName}:`);
                console.log(`  - Existing active players: ${existingActivePlayersOnCourt.length}`);
                console.log(`  - Players needed: ${playersNeeded}`);
                console.log(`  - Existing player names:`, existingActivePlayersOnCourt.map(p => p.playerName));
                
                if (playersNeeded <= 0) {
                  console.log(`✅ COURT FULL: ${courtName} already has ${existingActivePlayersOnCourt.length} players`);
                  toast({
                    title: "Court Full",
                    description: `${courtName} already has 4 players assigned.`,
                    variant: "destructive",
                  });
                  return;
                }
                
                // Smart selection: Take only what's needed with fair rotation
                const sortedPlayers = availablePlayers.sort((a, b) => {
                  // Primary sort: least games played first (fair rotation)
                  const gamesA = a.gamesPlayed || 0;
                  const gamesB = b.gamesPlayed || 0;
                  if (gamesA !== gamesB) return gamesA - gamesB;
                  
                  // Secondary sort: by player name for consistent ordering
                  return a.playerName.localeCompare(b.playerName);
                });
                
                // ✅ SMART SELECTION: Take only the number of players needed
                const selectedPlayers = sortedPlayers.slice(0, Math.min(playersNeeded, availablePlayers.length));
                
                console.log(`🎲 SELECTED PLAYERS for ${courtName}:`, selectedPlayers.map(p => ({
                  name: p.playerName,
                  gamesPlayed: p.gamesPlayed || 0,
                  reason: 'fair-rotation'
                })));
                
                // Update all selected players to "Picked" status and assign to court
                await Promise.all(
                  selectedPlayers.map(async (player) => {
                    const updateData = {
                      status: "Picked",
                      courtAssignment: courtName,
                      queuePosition: playersByStatus.Ready.findIndex(p => p.id === player.id)
                    };
                    
                    console.log(`📝 Updating player ${player.playerName} for ${courtName}:`, updateData);
                    
                    const response = await apiRequest("PUT", `/api/open-play-players/${player.id}`, updateData);
                    console.log(`✅ Update response for ${player.playerName}:`, response);
                  })
                );
                
                // Force cache invalidation to refresh UI
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
                
                console.log(`🎉 AUTO MATCH SUCCESS for ${courtName}: ${selectedPlayers.length} players assigned`);
                toast({
                  title: "Auto Match Success",
                  description: `${selectedPlayers.length} players assigned to ${courtName}.`,
                });
                
              } catch (error) {
                console.error(`💥 AUTO MATCH ERROR for ${courtName}:`, error);
                toast({
                  title: "Auto Match Error",
                  description: "Failed to process auto match. Please try again.",
                  variant: "destructive",
                });
              }
            };
            
            // Start Game handler - Court-specific
            const handleStartGame = async (courtName: string) => {
              try {
                console.log(`Start Game for ${courtName} - finding picked players...`);
                
                // Get picked players for THIS specific court only
                const pickedPlayersForCourt = players.filter(p => 
                  p.status === "Picked" && p.courtAssignment === courtName
                );
                
                console.log(`Picked players for ${courtName}:`, pickedPlayersForCourt.map(p => p.playerName));
                
                if (pickedPlayersForCourt.length === 0) {
                  toast({
                    title: "Start Game Failed",
                    description: `No picked players found for ${courtName}.`,
                    variant: "destructive",
                  });
                  return;
                }
                
                // Update picked players to "In-Game" status for this court only
                await Promise.all(
                  pickedPlayersForCourt.map(async (player) => {
                    const updateData = {
                      status: "In-Game"
                      // Keep courtAssignment unchanged
                    };
                    
                    console.log(`Starting game for player ${player.playerName} on ${courtName}`);
                    
                    const response = await apiRequest("PUT", `/api/open-play-players/${player.id}`, updateData);
                    console.log(`Start game response for ${player.playerName}:`, response);
                  })
                );
                
                // Force cache invalidation to refresh UI
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
                
                toast({
                  title: "Game Started",
                  description: `Game started on ${courtName} with ${pickedPlayersForCourt.length} players.`,
                });
                
              } catch (error) {
                console.error(`Start Game Error for ${courtName}:`, error);
                toast({
                  title: "Start Game Error",
                  description: "Failed to start game. Please try again.",
                  variant: "destructive",
                });
              }
            };
            
            // End Game handler - Court-specific with queue position restoration
            const handleEndGame = async (courtName: string) => {
              try {
                console.log(`End Game for ${courtName} - finding in-game players...`);
                
                // Get in-game players for THIS specific court only
                const inGamePlayersForCourt = players.filter(p => 
                  p.status === "In-Game" && p.courtAssignment === courtName
                );
                
                console.log(`In-game players for ${courtName}:`, inGamePlayersForCourt.map(p => p.playerName));
                
                if (inGamePlayersForCourt.length === 0) {
                  toast({
                    title: "End Game Failed",
                    description: `No in-game players found for ${courtName}.`,
                    variant: "destructive",
                  });
                  return;
                }
                
                // 🔄 FETCH FRESH DATA to calculate correct queue positions
                const currentPlayers = await queryClient.fetchQuery({
                  queryKey: ["/api/open-play-players/booking", bookingId],
                  staleTime: 0
                }) as OpenPlayPlayer[];
                
                // Find the maximum queue_position across ALL players for this booking
                const positions = currentPlayers.map(p => p.queuePosition).filter((n): n is number => n != null);
                const maxQueuePosition = positions.length ? Math.max(...positions) : 0;
                let nextQueuePosition = maxQueuePosition + 1;
                console.log(`📊 Starting queue position calculation: max position ${maxQueuePosition}, next position ${nextQueuePosition}`);
                
                // Update in-game players back to "Ready" status, increment gamesPlayed, and clear court assignment
                await Promise.all(
                  inGamePlayersForCourt.map(async (player, index) => {
                    try {
                      console.log(`Ending game for player ${player.playerName} on ${courtName}: current games=${player.gamesPlayed}, incrementing to ${(player.gamesPlayed || 0) + 1}`);
                      
                      // Each player gets a unique position at the END of the queue
                      const playerQueuePosition = nextQueuePosition + index;
                      console.log(`🔄 Queue positioning: ${player.playerName} → position ${playerQueuePosition} (end of queue)`);
                      
                      const updateData = {
                        gamesPlayed: (player.gamesPlayed || 0) + 1,
                        status: "Ready",
                        queuePosition: playerQueuePosition,
                        courtAssignment: undefined // Clear court assignment (sets to null in DB)
                      };

                      // Track status change with NEW timestamp (so they go to end of queue)
                      const now = new Date();
                      console.log(`Status change: ${player.playerName} ${player.status} → Ready with NEW timestamp ${now.toISOString()}`);
                      console.log(`✅ Final position: ${player.playerName} placed at position ${playerQueuePosition} (end of queue)`);
                      
                      const response = await apiRequest("PUT", `/api/open-play-players/${player.id}`, updateData);
                      console.log(`End game response for ${player.playerName}:`, response);
                      
                    } catch (error) {
                      console.error(`Failed to end game for player ${player.playerName} (${player.id}):`, error);
                      // Fallback to status-only update
                      await handlePlayerStatusUpdate(player.id, "Ready");
                    }
                  })
                );
                
                // Force cache invalidation after all updates are complete
                console.log("Invalidating queries to refresh UI with updated player data...");
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
                await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
                
                // Rebalance Ready queue to ensure fair ordering after game ends
                console.log(`Rebalancing Ready queue after ending games on ${courtName}`);
                
                try {
                  // Fetch updated players and rebalance Ready queue positions
                  const updatedPlayers = await queryClient.fetchQuery({
                    queryKey: ["/api/open-play-players/booking", bookingId],
                    staleTime: 0
                  }) as OpenPlayPlayer[];
                  
                  if (updatedPlayers) {
                    const readyPlayers = updatedPlayers.filter((p: OpenPlayPlayer) => p.status === "Ready");
                    
                    // Sort by queuePosition with stable sorting for ties
                    const sortedReadyPlayers = readyPlayers.sort((a: OpenPlayPlayer, b: OpenPlayPlayer) => {
                      // Handle null/undefined positions (place at end)
                      const posA = a.queuePosition;
                      const posB = b.queuePosition;
                      
                      // Both have positions
                      if (posA !== null && posA !== undefined && posB !== null && posB !== undefined) {
                        if (posA !== posB) return posA - posB;
                        // Tie-breaker: use player ID for stable sorting
                        return a.id.localeCompare(b.id);
                      }
                      
                      // Only A has position
                      if (posA !== null && posA !== undefined) return -1;
                      
                      // Only B has position
                      if (posB !== null && posB !== undefined) return 1;
                      
                      // Neither has position - sort by ID for stability
                      return a.id.localeCompare(b.id);
                    });
                    
                    // Debug: log current state before rebalancing
                    console.log("Ready players before rebalancing:", readyPlayers.map((p: OpenPlayPlayer) => ({ 
                      name: p.playerName, 
                      id: p.id, 
                      queuePosition: p.queuePosition 
                    })));
                    console.log("Sorted players for rebalancing:", sortedReadyPlayers.map((p: OpenPlayPlayer) => ({ 
                      name: p.playerName, 
                      id: p.id, 
                      queuePosition: p.queuePosition 
                    })));
                    
                    // Rebalance: assign sequential positions starting from 0
                    const rebalancePromises = sortedReadyPlayers.map(async (player: OpenPlayPlayer, index: number) => {
                      if (player.queuePosition !== index) {
                        console.log(`Rebalancing ${player.playerName}: position ${player.queuePosition} → ${index}`);
                        try {
                          const result = await apiRequest("PUT", `/api/open-play-players/${player.id}`, { queuePosition: index });
                          console.log(`Rebalance success for ${player.playerName}:`, result);
                          return result;
                        } catch (error) {
                          console.error(`Rebalance error for ${player.playerName}:`, error);
                          throw error;
                        }
                      }
                      return Promise.resolve();
                    });
                    
                    await Promise.all(rebalancePromises);
                    console.log(`Queue rebalancing completed for ${courtName}`);
                    
                    // Final refresh after rebalancing
                    await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players"] });
                    await queryClient.invalidateQueries({ queryKey: ["/api/open-play-players/booking", bookingId] });
                  }
                } catch (rebalanceError) {
                  console.error(`Queue rebalancing error for ${courtName}:`, rebalanceError);
                  // Don't throw - game ending succeeded, rebalancing is optional
                }
                
                toast({
                  title: "Game Ended",
                  description: `Game ended on ${courtName}. ${inGamePlayersForCourt.length} players returned to queue with restored positions.`,
                });
                
              } catch (error) {
                console.error(`End Game Error for ${courtName}:`, error);
                toast({
                  title: "End Game Error",
                  description: "Failed to end game. Please try again.",
                  variant: "destructive",
                });
              }
            };

            return (
          <div className="grid grid-cols-12 gap-6">
            {/* Left Side - Player Lists */}
            <div className="col-span-4 space-y-4">
              <h3 className="font-semibold text-lg mb-4">Queue Management</h3>
              
              {/* Player status tabs */}
              <Tabs defaultValue="Ready" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="Ready">Ready</TabsTrigger>
                  <TabsTrigger value="Resting">Resting</TabsTrigger>
                  <TabsTrigger value="Waitlist">Waitlist</TabsTrigger>
                  <TabsTrigger value="End-Game">End-Game</TabsTrigger>
                </TabsList>
                
                {["Ready", "Resting", "Waitlist", "End-Game"].map((status) => (
                  <TabsContent key={status} value={status} className="mt-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{status} ({playersByStatus[status as keyof typeof playersByStatus]?.length || 0})</h4>
                      </div>
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {(playersByStatus[status as keyof typeof playersByStatus] || []).map((player: OpenPlayPlayer) => (
                          <Card 
                            key={player.id} 
                            className="p-3 hover-elevate cursor-grab border-l-4 border-l-green-500"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", JSON.stringify({
                                id: player.id,
                                name: player.playerName,
                                opFee: player.opFee,
                                status: player.status
                              }));
                            }}
                            data-testid={`draggable-player-${player.id}`}
                          >
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                                <Users className="h-3 w-3 text-green-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{player.playerName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {player.level} - {player.gamesPlayed} games
                                </p>
                              </div>
                            </div>
                          </Card>
                        ))}
                        {(playersByStatus[status as keyof typeof playersByStatus] || []).length === 0 && (
                          <div className="text-center py-6 text-muted-foreground text-sm">
                            No players in {status}
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>

            {/* Right Side - Courts (much wider for better visibility) */}
            <div className="col-span-8">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg mb-4">Court Assignments</h3>
                
                {/* Court Grid */}
                <div className="grid grid-cols-2 gap-4">
                  {courts.map(court => (
                    <Card 
                      key={court} 
                      className={`p-4 transition-colors ${
                        dragOver === court 
                          ? "border-primary border-2 bg-primary/5" 
                          : "border-border"
                      }`}
                      onDragOver={(e) => handleDragOver(e, court)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, court)}
                      data-testid={`drop-zone-${court.toLowerCase().replace(' ', '-')}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium">{court}</h4>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="text-xs"
                            onClick={async () => {
                              try {
                                await handleAutoMatch(court);
                              } catch (error) {
                                console.error("Auto Match error:", error);
                                toast({
                                  title: "Auto Match Error",
                                  description: "Failed to process auto match request.",
                                  variant: "destructive",
                                });
                              }
                            }}
                            data-testid={`button-auto-match-${court.toLowerCase().replace(' ', '-')}`}
                          >
                            Auto Match
                          </Button>
                          {/* Show START GAME or END GAME based on court-specific player status */}
                          {(() => {
                            const pickedOnThisCourt = players.filter(p => p.status === "Picked" && p.courtAssignment === court);
                            const inGameOnThisCourt = players.filter(p => p.status === "In-Game" && p.courtAssignment === court);
                            
                            // Debug logging for START GAME button state
                            console.log(`START GAME Debug for ${court}:`, {
                              court,
                              pickedOnThisCourt: pickedOnThisCourt.map(p => ({ name: p.playerName, status: p.status, court: p.courtAssignment })),
                              inGameOnThisCourt: inGameOnThisCourt.map(p => ({ name: p.playerName, status: p.status, court: p.courtAssignment })),
                              allPlayers: players.map(p => ({ name: p.playerName, status: p.status, court: p.courtAssignment }))
                            });
                            
                            if (pickedOnThisCourt.length > 0) {
                              return (
                                <Button 
                                  size="sm" 
                                  variant="default"
                                  className="text-xs bg-green-600 hover:bg-green-700"
                                  onClick={() => handleStartGame(court)}
                                  data-testid={`button-start-game-${court.toLowerCase().replace(' ', '-')}`}
                                >
                                  START GAME
                                </Button>
                              );
                            } else if (inGameOnThisCourt.length > 0) {
                              return (
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  className="text-xs"
                                  onClick={() => handleEndGame(court)}
                                  data-testid={`button-end-game-${court.toLowerCase().replace(' ', '-')}`}
                                >
                                  END GAME
                                </Button>
                              );
                            } else {
                              return (
                                <Button 
                                  size="sm" 
                                  variant="secondary"
                                  className="text-xs"
                                  disabled
                                  data-testid={`button-start-game-${court.toLowerCase().replace(' ', '-')}`}
                                >
                                  START GAME
                                </Button>
                              );
                            }
                          })()}
                        </div>
                      </div>
                      
                      {/* Court Players Area */}
                      <div className="min-h-[120px] bg-muted/50 rounded-lg p-3 space-y-2">
                        {/* Show picked/in-game players for this court using courtAssignment */}
                        {players
                          .filter(p => (p.status === "Picked" || p.status === "In-Game") && p.courtAssignment === court)
                          .map(player => (
                          <div key={player.id} className="flex items-center justify-between bg-background p-2 rounded border">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{player.playerName}</p>
                              <p className="text-xs text-muted-foreground">
                                {player.level} - {player.gamesPlayed} games
                              </p>
                            </div>
                            <Badge variant="secondary" className="text-xs">
                              {player.status}
                            </Badge>
                          </div>
                        ))}
                        
                        {/* Placeholder for empty courts */}
                        {players.filter(p => (p.status === "Picked" || p.status === "In-Game") && p.courtAssignment === court).length === 0 && (
                          <div className="text-center text-muted-foreground text-sm py-4">
                            No players assigned
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </div>
            );
          })()} 
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Global Queue v2 Rotation Engine
interface PlayerForMatching {
  id: string;
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  gamesPlayed: number;
  opFee: string;
  status: string;
  waitTimeMinutes?: number; // Track waiting time for fairness
  queuePosition: number | null; // Track original queue position - CRITICAL for fairness
  lastGameEndTime?: Date; // Track when player last finished a game
}

interface Team {
  players: PlayerForMatching[];
  totalWeight: number;
}

interface MatchResult {
  teamA: PlayerForMatching[];
  teamB: PlayerForMatching[];
  balanceScore: number; // Lower is better
}

interface FairnessValidationResult {
  isValid: boolean;
  violations: string[];
  warnings: string[];
  fairnessScore: number; // 0-100, higher is better
}

// Global Queue v2 Implementation
class GlobalQueueV2 {
  private readonly skillWeights = { 'Beginner': 1, 'Intermediate': 2, 'Advanced': 3 };
  private readonly numberOfCourts: number;
  private readonly peekWindowSize: number;

  constructor(numberOfCourts: number) {
    this.numberOfCourts = numberOfCourts;
    this.peekWindowSize = Math.min(Math.max(4 * numberOfCourts + 4, 12), 32);
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

  private getPlayerWeight(player: PlayerForMatching): number {
    return this.skillWeights[player.level];
  }

  private calculateTeamWeight(players: PlayerForMatching[]): number {
    return players.reduce((sum, player) => sum + this.getPlayerWeight(player), 0);
  }

  private generateTeamCombinations(players: PlayerForMatching[]): MatchResult[] {
    const results: MatchResult[] = [];
    
    // Generate all possible combinations of 2 players for team A
    for (let i = 0; i < players.length - 1; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const teamA = [players[i], players[j]];
        const teamB = players.filter((_, idx) => idx !== i && idx !== j);
        
        if (teamB.length === 2) {
          const teamAWeight = this.calculateTeamWeight(teamA);
          const teamBWeight = this.calculateTeamWeight(teamB);
          const balanceScore = Math.abs(teamAWeight - teamBWeight);
          
          results.push({
            teamA,
            teamB,
            balanceScore
          });
        }
      }
    }
    
    return results.sort((a, b) => a.balanceScore - b.balanceScore);
  }

  private isSymmetricMix(teamA: PlayerForMatching[], teamB: PlayerForMatching[]): boolean {
    const getTeamLevelSignature = (team: PlayerForMatching[]): string => {
      return team.map(p => p.level.charAt(0)).sort().join('');
    };
    
    return getTeamLevelSignature(teamA) === getTeamLevelSignature(teamB);
  }

  private hasRecentPartnership(player1: PlayerForMatching, player2: PlayerForMatching): boolean {
    // TODO: Implement recent partnership tracking
    // For now, return false - this would need game history storage
    return false;
  }

  private shouldAvoidBackToBack(player: PlayerForMatching, readyQueue: PlayerForMatching[]): boolean {
    // Avoid back-to-back games if player recently played and others are waiting
    return player.gamesPlayed > 0 && readyQueue.length > 4;
  }

  private rateMatch(match: MatchResult, readyQueue: PlayerForMatching[]): number {
    let score = 0;
    
    // Primary: Balance (lower balance score is better)
    score += match.balanceScore * 10;
    
    // Bonus for symmetric mixes (A+I vs A+I, I+B vs I+B, etc.)
    if (this.isSymmetricMix(match.teamA, match.teamB)) {
      score -= 5;
    }
    
    // Enhanced fairness scoring with core invariants
    const allPlayers = [...match.teamA, ...match.teamB];
    
    // Core Invariant 1: Strict rotation - no second games before everyone gets first
    const hasSecondGameBeforeAllFirstGames = this.violatesStrictRotation(allPlayers, readyQueue);
    if (hasSecondGameBeforeAllFirstGames) {
      score += 50; // Heavy penalty for violating core fairness
    }
    
    // Core Invariant 2: Wait time fairness
    score += this.calculateWaitTimePenalty(allPlayers);
    
    // Core Invariant 3: Games played fairness with exponential penalty
    score += this.calculateGamesPlayedPenalty(allPlayers, readyQueue);
    
    // Penalty for back-to-back players when others are waiting
    allPlayers.forEach(player => {
      if (this.shouldAvoidBackToBack(player, readyQueue)) {
        score += 8;
      }
    });
    
    // Enhanced bonus for new players
    allPlayers.forEach(player => {
      if (player.gamesPlayed === 0) score -= 5; // Increased bonus for first-time players
      else if (player.gamesPlayed === 1) score -= 3;
      else if (player.gamesPlayed === 2) score -= 1;
    });
    
    return score;
  }

  // Core Invariant Testing Method 1: Strict Rotation Enforcement
  private violatesStrictRotation(selectedPlayers: PlayerForMatching[], readyQueue: PlayerForMatching[]): boolean {
    // Check if any selected player has more games than ANY waiting player with 0 games
    const maxGamesInSelection = Math.max(...selectedPlayers.map(p => p.gamesPlayed));
    const hasWaitingFirstTimers = readyQueue.some(p => p.gamesPlayed === 0);
    
    return maxGamesInSelection > 0 && hasWaitingFirstTimers;
  }

  // Core Invariant Testing Method 2: Wait Time Fairness
  private calculateWaitTimePenalty(players: PlayerForMatching[]): number {
    let penalty = 0;
    
    players.forEach(player => {
      const waitTime = player.waitTimeMinutes || 0;
      
      // Exponential bonus for longer wait times
      if (waitTime > 60) penalty -= 10; // 1+ hour wait
      else if (waitTime > 30) penalty -= 5; // 30+ minutes wait
      else if (waitTime > 15) penalty -= 2; // 15+ minutes wait
    });
    
    return penalty;
  }

  // Core Invariant Testing Method 3: Games Played Fairness
  private calculateGamesPlayedPenalty(selectedPlayers: PlayerForMatching[], allPlayers: PlayerForMatching[]): number {
    const avgGamesPlayed = allPlayers.reduce((sum, p) => sum + p.gamesPlayed, 0) / allPlayers.length;
    let penalty = 0;
    
    selectedPlayers.forEach(player => {
      const deviation = player.gamesPlayed - avgGamesPlayed;
      
      // Exponential penalty for players above average
      if (deviation > 1) penalty += Math.pow(deviation, 2) * 3;
      else if (deviation > 0) penalty += deviation * 2;
      
      // Bonus for players below average
      if (deviation < -1) penalty -= Math.abs(deviation) * 2;
      else if (deviation < 0) penalty -= Math.abs(deviation);
    });
    
    return penalty;
  }

  // Comprehensive Core Invariants Testing Framework
  public validateFairnessInvariants(
    selectedPlayers: PlayerForMatching[], 
    allPlayers: PlayerForMatching[]
  ): FairnessValidationResult {
    const violations: string[] = [];
    const warnings: string[] = [];
    
    // Invariant 1: Strict Rotation - No second games before everyone gets first
    const strictRotationViolation = this.checkStrictRotationInvariant(selectedPlayers, allPlayers);
    if (strictRotationViolation) {
      violations.push(strictRotationViolation);
    }
    
    // Invariant 2: Skill Balance - Teams must be reasonably balanced
    const skillBalanceViolation = this.checkSkillBalanceInvariant(selectedPlayers);
    if (skillBalanceViolation) {
      violations.push(skillBalanceViolation);
    }
    
    // Invariant 3: Games Played Variance - Distribution should be fair
    const gamesPlayedWarning = this.checkGamesPlayedVariance(selectedPlayers, allPlayers);
    if (gamesPlayedWarning) {
      warnings.push(gamesPlayedWarning);
    }
    
    // Invariant 4: Wait Time Fairness - Long waiters should get priority
    const waitTimeWarning = this.checkWaitTimeFairness(selectedPlayers, allPlayers);
    if (waitTimeWarning) {
      warnings.push(waitTimeWarning);
    }
    
    return {
      isValid: violations.length === 0,
      violations,
      warnings,
      fairnessScore: this.calculateOverallFairnessScore(selectedPlayers, allPlayers)
    };
  }

  private checkStrictRotationInvariant(selectedPlayers: PlayerForMatching[], allPlayers: PlayerForMatching[]): string | null {
    const maxGamesSelected = Math.max(...selectedPlayers.map(p => p.gamesPlayed));
    const minGamesWaiting = Math.min(...allPlayers.filter(p => !selectedPlayers.includes(p)).map(p => p.gamesPlayed));
    
    if (maxGamesSelected > minGamesWaiting) {
      return `VIOLATION: Player with ${maxGamesSelected} games selected while player with ${minGamesWaiting} games waiting`;
    }
    
    return null;
  }

  private checkSkillBalanceInvariant(selectedPlayers: PlayerForMatching[]): string | null {
    if (selectedPlayers.length < 4) return null;
    
    // Calculate team balance for 4-player game
    const teamCombinations = this.generateTeamCombinations(selectedPlayers);
    const bestBalance = Math.min(...teamCombinations.map(combo => combo.balanceScore));
    
    if (bestBalance > 3) { // Tolerance of 3 skill points difference
      return `VIOLATION: Skill imbalance too high (${bestBalance} points difference)`;
    }
    
    return null;
  }

  private checkGamesPlayedVariance(selectedPlayers: PlayerForMatching[], allPlayers: PlayerForMatching[]): string | null {
    const selectedGames = selectedPlayers.map(p => p.gamesPlayed);
    const avgSelected = selectedGames.reduce((sum, g) => sum + g, 0) / selectedGames.length;
    const avgAll = allPlayers.reduce((sum, p) => sum + p.gamesPlayed, 0) / allPlayers.length;
    
    if (avgSelected > avgAll + 0.5) {
      return `WARNING: Selected players have significantly more games (${avgSelected.toFixed(1)} vs ${avgAll.toFixed(1)} average)`;
    }
    
    return null;
  }

  private checkWaitTimeFairness(selectedPlayers: PlayerForMatching[], allPlayers: PlayerForMatching[]): string | null {
    const longWaiters = allPlayers.filter(p => (p.waitTimeMinutes || 0) > 30 && !selectedPlayers.includes(p));
    const selectedShortWaiters = selectedPlayers.filter(p => (p.waitTimeMinutes || 0) < 15);
    
    if (longWaiters.length > 0 && selectedShortWaiters.length > 0) {
      return `WARNING: ${longWaiters.length} long waiters (30+ min) skipped for ${selectedShortWaiters.length} short waiters (<15 min)`;
    }
    
    return null;
  }

  private calculateOverallFairnessScore(selectedPlayers: PlayerForMatching[], allPlayers: PlayerForMatching[]): number {
    let score = 100; // Start with perfect score
    
    // Deduct for games played imbalance
    const selectedAvg = selectedPlayers.reduce((sum, p) => sum + p.gamesPlayed, 0) / selectedPlayers.length;
    const allAvg = allPlayers.reduce((sum, p) => sum + p.gamesPlayed, 0) / allPlayers.length;
    score -= Math.abs(selectedAvg - allAvg) * 10;
    
    // Deduct for wait time unfairness
    const avgWaitSelected = selectedPlayers.reduce((sum, p) => sum + (p.waitTimeMinutes || 0), 0) / selectedPlayers.length;
    const avgWaitAll = allPlayers.reduce((sum, p) => sum + (p.waitTimeMinutes || 0), 0) / allPlayers.length;
    if (avgWaitSelected < avgWaitAll - 10) {
      score -= 15; // Penalty for selecting players with lower wait times
    }
    
    return Math.max(0, score);
  }

  autoMatch(
    readyQueue: PlayerForMatching[], 
    existingPlayers: PlayerForMatching[] = []
  ): PlayerForMatching[] | null {
    const playersNeeded = 4 - existingPlayers.length;
    
    console.log(`🔧 GlobalQueueV2.autoMatch(): ${readyQueue.length} players available, need ${playersNeeded} for court`);
    
    // 🔒 CRITICAL FIX: Ensure strict queue position sorting before processing
    // Sort by queuePosition ascending to guarantee "first come, first play" 
    const strictSortedQueue = [...readyQueue].sort((a, b) => {
      const posA = Number(a.queuePosition); // Coerce to number for safe comparison
      const posB = Number(b.queuePosition);
      
      // Both have valid positions - sort by queue position ascending
      if (!isNaN(posA) && !isNaN(posB)) {
        if (posA !== posB) return posA - posB;
        // Tie-breaker: use player name for stable sorting
        return a.name.localeCompare(b.name);
      }
      
      // Only A has valid position (A comes first)
      if (!isNaN(posA)) return -1;
      
      // Only B has valid position (B comes first)  
      if (!isNaN(posB)) return 1;
      
      // Neither has valid position - sort by name for stability
      return a.name.localeCompare(b.name);
    });
    
    // 🐛 CRITICAL DEBUG: Log detailed queue state to understand the discrepancy
    console.log(`🔍 DETAILED QUEUE DEBUG:`);
    console.log(`🔍 Original order vs Queue Position sorted order:`);
    console.log(`🔍 ORIGINAL first 10 players received by algorithm:`);
    readyQueue.slice(0, 10).forEach((player, index) => {
      console.log(`🔍   ${index + 1}. ${player.name} (queuePos: ${player.queuePosition ?? 'undefined'}, level: ${player.level})`);
    });
    console.log(`🔍 SORTED first 10 players (by queue position):`);
    strictSortedQueue.slice(0, 10).forEach((player, index) => {
      console.log(`🔍   ${index + 1}. ${player.name} (queuePos: ${player.queuePosition ?? 'undefined'}, level: ${player.level})`);
    });
    
    if (playersNeeded <= 0) {
      console.log(`🔧 Returning empty array - no players needed (${playersNeeded} <= 0)`);
      return [];
    }
    
    if (strictSortedQueue.length < playersNeeded) {
      console.error(`🔧 INSUFFICIENT PLAYERS: ${strictSortedQueue.length} available, need ${playersNeeded}`);
      return null;
    }
    
    // 🔒 ABSOLUTE QUEUE FAIRNESS: Use sorted queue to ensure "first come, first play"
    // Skill balancing only affects team arrangement (which players on Team A vs Team B)
    
    const eligiblePlayers = this.filterEligiblePlayersWithBackToBack(strictSortedQueue);
    
    // 🐛 DEBUG: Check if filtering changed anything
    if (eligiblePlayers.length !== strictSortedQueue.length) {
      console.log(`🚫 FILTERING APPLIED: ${strictSortedQueue.length} → ${eligiblePlayers.length} players`);
      console.log(`🚫 Filtered out:`, strictSortedQueue.filter(p => !eligiblePlayers.includes(p)).map(p => p.name));
    } else {
      console.log(`🚫 NO FILTERING: All ${strictSortedQueue.length} players remain eligible`);
    }
    
    if (eligiblePlayers.length < playersNeeded) {
      console.log(`🔄 FALLBACK: Insufficient eligible players (${eligiblePlayers.length}), using strict queue order`);
      return strictSortedQueue.slice(0, playersNeeded);
    }
    
    // STRICT SELECTION: Always take the first N eligible players - no exceptions
    const selectedPlayers = eligiblePlayers.slice(0, playersNeeded);
    
    console.log(`🔒 ABSOLUTE FAIRNESS: Selected first ${playersNeeded} eligible players by queue position`);
    selectedPlayers.forEach((player, index) => {
      console.log(`🔒   ${index + 1}. ${player.name} (pos: ${player.queuePosition ?? 'undefined'}, level: ${player.level}, id: ${player.id})`);
    });
    
    // 🎯 SKILL OPTIMIZATION: Only optimize team arrangement, not player selection
    if (selectedPlayers.length === 4 && existingPlayers.length === 0) {
      const optimizedTeams = this.optimizeTeamArrangement(selectedPlayers);
      if (optimizedTeams) {
        console.log(`⚖️ TEAM OPTIMIZATION: Arranged as ${optimizedTeams.teamA.map(p => p.name).join('+')} vs ${optimizedTeams.teamB.map(p => p.name).join('+')}`);
        return [...optimizedTeams.teamA, ...optimizedTeams.teamB];
      }
    }
    
    console.log(`✅ FINAL SELECTION: ${selectedPlayers.map(p => `${p.name}(${p.level})`).join(', ')}`);
    return selectedPlayers;
  }
  
  private filterEligiblePlayersWithBackToBack(players: PlayerForMatching[]): PlayerForMatching[] {
    // TODO: Implement back-to-back rule when we have lastGameEndTime metadata
    // For now, return all players but log the intent
    console.log(`🚫 BACK-TO-BACK CHECK: No filtering applied yet (needs lastGameEndTime metadata)`);
    return players;
  }
  
  private optimizeTeamArrangement(fourPlayers: PlayerForMatching[]): { teamA: PlayerForMatching[], teamB: PlayerForMatching[] } | null {
    if (fourPlayers.length !== 4) return null;
    
    const teamCombinations = this.generateTeamCombinations(fourPlayers);
    
    if (teamCombinations.length === 0) {
      console.log(`⚖️ NO TEAM ARRANGEMENTS: Returning players in order`);
      return { teamA: fourPlayers.slice(0, 2), teamB: fourPlayers.slice(2, 4) };
    }
    
    let bestArrangement = teamCombinations[0];
    let bestScore = this.calculateTeamArrangementScore(bestArrangement);
    
    console.log(`⚖️ EVALUATING TEAM ARRANGEMENTS:`);
    for (const arrangement of teamCombinations.slice(0, 3)) { // Limit for performance
      const score = this.calculateTeamArrangementScore(arrangement);
      console.log(`⚖️   ${arrangement.teamA.map(p => p.level[0]).join('')} vs ${arrangement.teamB.map(p => p.level[0]).join('')}: score ${score}`);
      
      if (score < bestScore) {
        bestScore = score;
        bestArrangement = arrangement;
      }
    }
    
    return bestArrangement;
  }
  
  private calculateTeamArrangementScore(arrangement: MatchResult): number {
    const teamALevels = arrangement.teamA.map(p => p.level).sort();
    const teamBLevels = arrangement.teamB.map(p => p.level).sort();
    
    // Start with skill balance score
    const teamASkill = this.getTeamSkillSum(arrangement.teamA);
    const teamBSkill = this.getTeamSkillSum(arrangement.teamB);
    let score = Math.abs(teamASkill - teamBSkill) * 10;
    
    // Apply user's preference bonuses
    // Same level teams (AAAA, IIII, BBBB) - strongest preference
    if (this.isSameLevel(teamALevels) && this.isSameLevel(teamBLevels)) {
      score -= 50;
      console.log(`🎯 SAME-LEVEL BONUS: ${teamALevels.join('')} vs ${teamBLevels.join('')}`);
    }
    // Balanced mixed teams (A+I vs A+I, I+B vs I+B) - good preference  
    else if (this.isBalancedMix(teamALevels, teamBLevels)) {
      score -= 30;
      console.log(`🎯 BALANCED-MIX BONUS: ${teamALevels.join('')} vs ${teamBLevels.join('')}`);
    }
    // A+B vs A+B (last resort) gets no bonus but isn't penalized
    
    return score;
  }
  
  
  
  private isSameLevel(levels: string[]): boolean {
    return levels.every(level => level === levels[0]);
  }
  
  private isBalancedMix(teamA: string[], teamB: string[]): boolean {
    const aStr = teamA.join('');
    const bStr = teamB.join('');
    
    // Check for A+I vs A+I or I+B vs I+B patterns
    return (aStr === bStr) && !this.isSameLevel(teamA);
  }
  
  private getTeamSkillSum(team: PlayerForMatching[]): number {
    return team.reduce((sum, player) => {
      switch (player.level) {
        case 'Advanced': return sum + 3;
        case 'Intermediate': return sum + 2;
        case 'Beginner': return sum + 1;
        default: return sum + 2; // Default to intermediate
      }
    }, 0);
  }
  
  // Helper method to generate combinations from a specific window of players
  private generateCombinationsFromWindow(players: PlayerForMatching[], size: number): PlayerForMatching[][] {
    if (size === 1) return players.map(item => [item]);
    
    const combinations: PlayerForMatching[][] = [];
    for (let i = 0; i < players.length - size + 1; i++) {
      const rest = this.generateCombinationsFromWindow(players.slice(i + 1), size - 1);
      rest.forEach(combination => {
        combinations.push([players[i], ...combination]);
      });
    }
    return combinations;
  }
}

// Court Assignment Interface Component
function CourtAssignmentInterface({ 
  courts, 
  readyPlayers = [],
  onPlayerStatusUpdate,
  bookingId 
}: { 
  courts: string[];
  readyPlayers?: OpenPlayPlayer[];
  onPlayerStatusUpdate?: (playerId: string, newStatus: string) => Promise<void>;
  bookingId: string;
}) {
  const [courtAssignments, setCourtAssignments] = useState<{[key: string]: any[]}>({});
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [playerInput, setPlayerInput] = useState<{[key: string]: string}>({});
  const { toast } = useToast();

  // Initialize Global Queue v2 engine
  const queueEngine = new GlobalQueueV2(courts.length);

  // State to track player timestamps for wait time calculation and queue ordering
  const [playerTimestamps, setPlayerTimestamps] = useState<{[playerId: string]: { readySince?: Date, lastGameEnd?: Date }}>({});

  // Convert OpenPlayPlayer to PlayerForMatching format with real-time wait tracking
  const convertToMatchingFormat = (player: OpenPlayPlayer): PlayerForMatching => {
    const timestamps = playerTimestamps[player.id] || {};
    const now = new Date();
    
    // Calculate wait time if player is in Ready status
    let waitTimeMinutes = 0;
    if (player.status === 'Ready' && timestamps.readySince) {
      waitTimeMinutes = Math.floor((now.getTime() - timestamps.readySince.getTime()) / (1000 * 60));
    }
    
    return {
      id: player.id,
      name: player.playerName,
      level: (player.level || 'Intermediate') as 'Beginner' | 'Intermediate' | 'Advanced',
      gamesPlayed: player.gamesPlayed || 0,
      opFee: player.opFee,
      status: player.status,
      waitTimeMinutes,
      queuePosition: player.queuePosition ?? null, // CRITICAL: Include queue position for fairness
      lastGameEndTime: timestamps.lastGameEnd
    };
  };

  // Track when players change status to Ready (start waiting)
  const trackPlayerStatusChange = (playerId: string, newStatus: string, oldStatus?: string) => {
    const now = new Date();
    
    setPlayerTimestamps(prev => {
      const current = prev[playerId] || {};
      
      if (newStatus === 'Ready' && oldStatus !== 'Ready') {
        // Player just became Ready - start tracking wait time
        return {
          ...prev,
          [playerId]: { ...current, readySince: now }
        };
      } else if (oldStatus === 'In-Game' && newStatus === 'Ready') {
        // Player finished game and returned to Ready - track game end time
        return {
          ...prev,
          [playerId]: { ...current, readySince: now, lastGameEnd: now }
        };
      }
      
      return prev;
    });
  };

  const handleAutoMatch = async (courtName: string) => {
    try {
      // 🔥 CRITICAL FIX: Get fresh current player data instead of using stale props
      console.log("🚀 Auto Match: Fetching fresh player data...");
      
      // Fetch current players to ensure we have up-to-date data after games end
      const currentPlayers = await queryClient.fetchQuery({
        queryKey: ["/api/open-play-players/booking", bookingId],
        staleTime: 0
      }) as OpenPlayPlayer[];
      
      // 🐛 DEBUG: Check for state inconsistency bug
      const playersOnCourtFromDB = currentPlayers.filter(p => p.courtAssignment === courtName);
      const playersOnCourtFromState = courtAssignments[courtName] || [];
      
      console.log(`🔍 COURT STATE DEBUG for ${courtName}:`);
      console.log(`  - DB shows ${playersOnCourtFromDB.length} players assigned to ${courtName}`);
      console.log(`  - State shows ${playersOnCourtFromState.length} players assigned to ${courtName}`);
      console.log(`  - DB player IDs:`, playersOnCourtFromDB.map(p => p.id));
      console.log(`  - State player IDs:`, playersOnCourtFromState.map(p => p.id));
      
      // 🔧 FIX: Correct state inconsistency - handle DB>0/state=0 case (the actual bug)
      if (playersOnCourtFromDB.length > 0 && playersOnCourtFromState.length === 0) {
        console.log(`🧹 FIXING: Populating missing ${courtName} state with ${playersOnCourtFromDB.length} players from DB`);
        setCourtAssignments(prev => ({
          ...prev,
          [courtName]: playersOnCourtFromDB
        }));
      }
      // Also handle the opposite case for completeness
      else if (playersOnCourtFromDB.length === 0 && playersOnCourtFromState.length > 0) {
        console.log(`🧹 CLEANING: Removing stale players from ${courtName} state`);
        setCourtAssignments(prev => ({
          ...prev,
          [courtName]: []
        }));
      }
      
      // Filter for current Ready players with fresh data
      const currentReadyPlayers = currentPlayers.filter(p => p.status === 'Ready');
      
      // 🔄 CRITICAL FIX: Apply queue position sorting (same as UI display)
      const sortedReadyPlayers = currentReadyPlayers.sort((a, b) => {
        // Queue position-based sorting: Sort by queue_position (ascending), then by name for consistency
        const posA = a.queuePosition;
        const posB = b.queuePosition;
        
        // Both have positions
        if (posA !== null && posA !== undefined && posB !== null && posB !== undefined) {
          if (posA !== posB) return posA - posB;
          // Tie-breaker: use player name for stable sorting
          return a.playerName.localeCompare(b.playerName);
        }
        
        // Only A has position (A comes first)
        if (posA !== null && posA !== undefined) return -1;
        
        // Only B has position (B comes first)
        if (posB !== null && posB !== undefined) return 1;
        
        // Neither has position - sort by name for stability
        return a.playerName.localeCompare(b.playerName);
      });
      
      console.log(`🎯 Auto Match: Found ${currentReadyPlayers.length} Ready players, sorted by queue position`);
      console.log(`🔄 Queue order for Auto Match:`, sortedReadyPlayers.map(p => `${p.playerName}(pos:${p.queuePosition})`));
      
      // Convert ready players to matching format
      const matchingReadyPlayers = sortedReadyPlayers.map(convertToMatchingFormat);

      // ✅ FIX: Get existing players on this court from FRESH DATABASE DATA
      // Count only active players (Picked/In-Game) assigned to this court
      const existingActivePlayersOnCourt = currentPlayers.filter(p => 
        (p.status === 'Picked' || p.status === 'In-Game') && 
        p.courtAssignment === courtName
      );
      
      const existingPlayersOnCourt = existingActivePlayersOnCourt
        .map(p => convertToMatchingFormat(p));

      // 🔍 DEBUG: Log algorithm inputs before calling autoMatch
      console.log(`🎲 AUTO MATCH ALGORITHM INPUTS for ${courtName}:`);
      console.log(`  - Ready players for matching:`, matchingReadyPlayers.length);
      console.log(`  - Existing ACTIVE players on court:`, existingPlayersOnCourt.length);
      console.log(`  - Players needed to fill court:`, 4 - existingPlayersOnCourt.length);
      console.log(`  - Existing player names:`, existingActivePlayersOnCourt.map(p => p.playerName));
      console.log(`  - Ready player details:`, matchingReadyPlayers.map(p => ({ name: p.name, level: p.level, gamesPlayed: p.gamesPlayed })));

      // Use Global Queue v2 to find best match
      const selectedPlayers = queueEngine.autoMatch(matchingReadyPlayers, existingPlayersOnCourt);
      
      console.log(`🎯 AUTO MATCH RESULT for ${courtName}:`, selectedPlayers ? `SUCCESS - ${selectedPlayers.length} players selected` : "FAILED - null returned");
      
      // ✅ CRITICAL SAFEGUARD: Ensure we don't exceed court capacity
      const maxPlayersWeCanAdd = 4 - existingPlayersOnCourt.length;
      if (selectedPlayers && selectedPlayers.length > maxPlayersWeCanAdd) {
        console.warn(`🛡️ SAFEGUARD: Auto Match selected ${selectedPlayers.length} players, but only ${maxPlayersWeCanAdd} spots available`);
        console.warn(`🛡️ TRIMMING: Keeping only first ${maxPlayersWeCanAdd} players to prevent overflow`);
        selectedPlayers.splice(maxPlayersWeCanAdd); // Trim excess players
      }

      if (!selectedPlayers || selectedPlayers.length === 0) {
        console.error(`❌ AUTO MATCH FAILED for ${courtName}:`);
        console.error(`  - Input: ${matchingReadyPlayers.length} ready players available`);
        console.error(`  - Algorithm returned:`, selectedPlayers);
        console.error(`  - This should not happen with ${matchingReadyPlayers.length} ready players!`);
        
        toast({
          title: "Auto Match Failed",
          description: `Algorithm failed despite ${matchingReadyPlayers.length} ready players. Check console for details.`,
          variant: "destructive",
        });
        return;
      }

      // Run comprehensive fairness validation on the selected match
      const fairnessValidation = queueEngine.validateFairnessInvariants(
        selectedPlayers,
        matchingReadyPlayers
      );
      
      console.log(`=== FAIRNESS VALIDATION for ${courtName} ===`);
      console.log(`Selected Players:`, selectedPlayers.map(p => ({ 
        name: p.name, 
        gamesPlayed: p.gamesPlayed, 
        level: p.level,
        waitTimeMinutes: p.waitTimeMinutes 
      })));
      console.log(`Fairness Score: ${fairnessValidation.fairnessScore}/100`);
      console.log(`Is Valid: ${fairnessValidation.isValid}`);
      
      // Log any violations or warnings with prominence
      if (fairnessValidation.violations.length > 0) {
        console.error(`🚨 FAIRNESS VIOLATIONS for ${courtName}:`, fairnessValidation.violations);
        toast({
          title: "Fairness Violation Detected",
          description: `Auto Match for ${courtName} may not be optimal. Check console for details.`,
          variant: "destructive",
        });
      }
      if (fairnessValidation.warnings.length > 0) {
        console.warn(`⚠️ FAIRNESS WARNINGS for ${courtName}:`, fairnessValidation.warnings);
      }
      
      console.log(`Full Validation Result:`, fairnessValidation);
      console.log(`=== END FAIRNESS VALIDATION ===`);

      // Add matched players to court
      setCourtAssignments(prev => ({
        ...prev,
        [courtName]: [...(prev[courtName] || []), ...selectedPlayers]
      }));

      // Update player statuses to Picked
      selectedPlayers.forEach(player => {
        onPlayerStatusUpdate?.(player.id, 'Picked');
      });

      // Show success message
      const teamInfo = selectedPlayers.length === 4 ? 
        `Full match (${selectedPlayers.length} players)` : 
        `Added ${selectedPlayers.length} players`;
      
      toast({
        title: "Auto Match Success",
        description: `${teamInfo} assigned to ${courtName} using Global Queue v2 fairness algorithm.`,
      });

    } catch (error) {
      console.error('Auto Match Error:', error);
      toast({
        title: "Auto Match Error",
        description: "Failed to process auto match. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDragOver = (e: React.DragEvent, courtName: string) => {
    e.preventDefault();
    setDragOver(courtName);
  };

  const handleDragLeave = () => {
    setDragOver(null);
  };

  const handleDrop = (e: React.DragEvent, courtName: string) => {
    e.preventDefault();
    setDragOver(null);
    
    try {
      const playerData = JSON.parse(e.dataTransfer.getData("text/plain"));
      
      // Add player to court assignment
      setCourtAssignments(prev => ({
        ...prev,
        [courtName]: [...(prev[courtName] || []), playerData]
      }));
    } catch (error) {
      console.error("Failed to parse dropped player data:", error);
    }
  };

  const handleAddPlayerByText = (courtName: string) => {
    const playerName = playerInput[courtName]?.trim();
    if (!playerName) return;

    // Create a mock player object for text input
    const newPlayer = {
      id: `manual-${Date.now()}`,
      name: playerName,
      opFee: "0.00",
      status: "Ready"
    };

    setCourtAssignments(prev => ({
      ...prev,
      [courtName]: [...(prev[courtName] || []), newPlayer]
    }));

    // Clear input
    setPlayerInput(prev => ({ ...prev, [courtName]: "" }));
  };

  const handleRemovePlayer = (courtName: string, playerIndex: number) => {
    setCourtAssignments(prev => ({
      ...prev,
      [courtName]: prev[courtName]?.filter((_, index) => index !== playerIndex) || []
    }));
  };

  const handleClearCourt = (courtName: string) => {
    setCourtAssignments(prev => ({
      ...prev,
      [courtName]: []
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Courts</span>
          <Button variant="outline" size="sm">
            Show All Courts
          </Button>
        </CardTitle>
        <CardDescription>
          Drag players from the ready list or type names directly to assign players to courts
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4">
          {courts.map((court, index) => (
            <Card 
              key={court} 
              className={`border-2 border-dashed p-4 transition-colors ${
                dragOver === court 
                  ? "border-primary bg-primary/5" 
                  : "border-muted-foreground/25"
              }`}
              onDragOver={(e) => handleDragOver(e, court)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, court)}
              data-testid={`court-${index + 1}`}
            >
              <div className="space-y-3">
                {/* Court Header */}
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg">{court}</h3>
                  <Badge variant="outline">ID: {index + 1}</Badge>
                </div>

                {/* Court Players */}
                <div className="min-h-[120px] space-y-2">
                  {courtAssignments[court]?.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {courtAssignments[court]?.map((player, playerIndex) => (
                        <Card 
                          key={`${player.id}-${playerIndex}`} 
                          className="p-3 bg-orange-50 border-orange-200"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium">{player.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {player.level} - {player.gamesPlayed} games
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemovePlayer(court, playerIndex)}
                              className="h-6 w-6 p-0"
                              data-testid={`remove-player-${court}-${playerIndex}`}
                            >
                              ×
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-20 text-muted-foreground text-sm">
                      Drop players here or type names below
                    </div>
                  )}
                </div>

                {/* Text Input for Direct Assignment */}
                <div className="flex space-x-2">
                  <Input
                    placeholder="Type player name..."
                    value={playerInput[court] || ""}
                    onChange={(e) => setPlayerInput(prev => ({ 
                      ...prev, 
                      [court]: e.target.value 
                    }))}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddPlayerByText(court);
                      }
                    }}
                    className="text-sm"
                    data-testid={`input-player-${court}`}
                  />
                  <Button 
                    size="sm" 
                    onClick={() => handleAddPlayerByText(court)}
                    data-testid={`button-add-player-${court}`}
                  >
                    Add
                  </Button>
                </div>

                {/* Court Management Buttons */}
                <div className="flex justify-between items-center pt-2 border-t">
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleClearCourt(court)}
                      data-testid={`button-clear-${court}`}
                    >
                      Clear Players
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={async () => {
                        try {
                          await handleAutoMatch(court);
                        } catch (error) {
                          console.error("Auto Match error:", error);
                          toast({
                            title: "Auto Match Error", 
                            description: "Failed to process auto match request.",
                            variant: "destructive",
                          });
                        }
                      }}
                      data-testid={`button-auto-match-${court}`}
                      className="bg-blue-50 text-blue-700 hover:bg-blue-100"
                    >
                      Auto Match
                    </Button>
                  </div>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="default">
                      Show on Screen
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="bg-green-50 text-green-700 hover:bg-green-100"
                      data-testid={`button-start-game-${court}`}
                    >
                      START GAME
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Queue Management Interface Component
function QueueManagementInterface({ players }: { players: OpenPlayPlayer[] }) {
  const { toast } = useToast();

  // Group players by status
  const playersByStatus = {
    Ready: players.filter(p => p.status === "Ready"),
    Resting: players.filter(p => p.status === "Resting"),
    Waitlist: players.filter(p => p.status === "Waitlist"),
    "End-Game": players.filter(p => p.status === "End-Game")
  };

  const courts = COURT_ASSIGNMENTS;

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

      {/* Main Queue Interface - Narrower left side, wider courts */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Side - Player Queues (narrower and more compact) */}
        <div className="col-span-4">
          <Tabs defaultValue="Ready" className="w-full">
            <TabsList className="grid w-full grid-cols-4 text-xs">
              {PLAYER_STATUS_OPTIONS.map((status) => (
                <TabsTrigger key={status} value={status} className="relative text-xs">
                  {status} ({playersByStatus[status as keyof typeof playersByStatus]?.length || 0})
                </TabsTrigger>
              ))}
            </TabsList>

            {PLAYER_STATUS_OPTIONS.map((status) => (
              <TabsContent key={status} value={status} className="space-y-4">
                <div className="space-y-2">
                  {/* Search */}
                  <div className="flex items-center space-x-2 mb-4">
                    <Input
                      placeholder="Search by name..."
                      className="text-sm h-8"
                    />
                  </div>

                  {/* Player List - More compact */}
                  <div className="space-y-1 max-h-96 overflow-y-auto">
                    {(playersByStatus[status as keyof typeof playersByStatus] || []).map((player) => (
                      <Card 
                        key={player.id} 
                        className="p-3 hover-elevate cursor-grab border-l-4 border-l-green-500"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", JSON.stringify({
                            id: player.id,
                            name: player.playerName,
                            opFee: player.opFee,
                            status: player.status
                          }));
                        }}
                        data-testid={`draggable-player-${player.id}`}
                      >
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                            <Users className="h-3 w-3 text-green-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{player.playerName}</p>
                            <p className="text-xs text-muted-foreground">
                              {player.level} - {player.gamesPlayed} games
                            </p>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {(playersByStatus[status as keyof typeof playersByStatus] || []).length === 0 && (
                      <div className="text-center py-6 text-muted-foreground text-sm">
                        No players in {status}
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

      </div>
    </div>
  );
}

export default function OpenPlayDetails() {
  return (
    <ProtectedRoute>
      <OpenPlayDetailsContent />
    </ProtectedRoute>
  );
}