import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Calendar, Plus, Clock, Users, DollarSign, ChevronLeft, ChevronRight, CalendarDays, Edit, X, Trash2, ArrowUpDown, Settings, LogOut, Search, Filter } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format, addDays, subDays } from "date-fns";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Booking, InsertBooking } from "@shared/schema";
import { insertBookingSchema, RENTAL_TYPES, COURT_NUMBERS, FROM_TIME_SLOTS, TO_TIME_SLOTS, PAYMENT_STATUS, PAYMENT_METHODS, PAYMENT_RECEIVED_BY, BOOKING_STATUS } from "@shared/schema";
import CalendarView from "@/components/calendar-view";
import logoUrl from "@assets/TPG_1758442491678.jpg";

const RENTAL_TYPE_COLORS = {
  "Court Rental": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  "Beginners Clinic": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", 
  "Private Coaching": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  "Open Play": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
};

const PAYMENT_STATUS_COLORS = {
  "Paid": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "Pending": "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200",
  "Partial": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
};

const BOOKING_STATUS_COLORS = {
  "active": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "cancelled": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
};

type SortField = "time" | "renter" | "court" | "type" | "payment" | "amount" | "created";
type SortDirection = "asc" | "desc";

export default function Home() {
  const { user, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [sortField, setSortField] = useState<SortField>("time");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [filterByRenter, setFilterByRenter] = useState("");
  const dateString = format(selectedDate, "yyyy-MM-dd");
  const { toast } = useToast();

  const { data: rawSelectedDateBookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["/api/bookings/by-date", dateString],
  });

  // Filter and sort bookings
  const selectedDateBookings = rawSelectedDateBookings
    .filter(booking => 
      filterByRenter === "" || 
      booking.renterName.toLowerCase().includes(filterByRenter.toLowerCase())
    )
    .sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "time":
          comparison = a.fromTime.localeCompare(b.fromTime);
          break;
        case "renter":
          comparison = a.renterName.localeCompare(b.renterName);
          break;
        case "amount":
          comparison = parseFloat(a.totalAmountToPay) - parseFloat(b.totalAmountToPay);
          break;
        case "created":
          comparison = new Date(a.createdAt || "").getTime() - new Date(b.createdAt || "").getTime();
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

  const { data: allBookings = [] } = useQuery<Booking[]>({
    queryKey: ["/api/bookings"],
  });

  // Calculate stats (excluding cancelled bookings)
  const activeBookings = allBookings.filter(booking => booking.status !== "cancelled");
  const activeSelectedDateBookings = selectedDateBookings.filter(booking => booking.status !== "cancelled");
  
  const totalBookings = activeBookings.length;
  const selectedDateRevenue = activeSelectedDateBookings.reduce((sum: number, booking: Booking) => 
    sum + parseFloat(booking.totalAmountToPay), 0
  );
  const pendingPayments = activeBookings.filter((booking: Booking) => 
    booking.paymentStatus === "Pending" || booking.paymentStatus === "Partial"
  ).length;

  // Calculate monthly sales (current month)
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthlySales = activeBookings
    .filter((booking: Booking) => {
      const bookingDate = new Date(booking.date);
      return bookingDate.getMonth() === currentMonth && bookingDate.getFullYear() === currentYear;
    })
    .reduce((sum: number, booking: Booking) => sum + parseFloat(booking.totalAmountToPay), 0);

  // Sorting function
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };


  const goToPreviousDay = () => {
    setSelectedDate(prev => subDays(prev, 1));
  };

  const goToNextDay = () => {
    setSelectedDate(prev => addDays(prev, 1));
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  // Helper function to convert time to minutes
  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Helper function to calculate hours between times
  const calculateHours = (fromTime: string, endTime: string): number => {
    if (!fromTime || !endTime) return 0;
    
    const fromMinutes = timeToMinutes(fromTime);
    let endMinutes = timeToMinutes(endTime);
    
    // Handle 00:00 as next day midnight
    if (endTime === "00:00") {
      endMinutes = 24 * 60; // Next day midnight
    }
    
    return Math.max(0, Math.round((endMinutes - fromMinutes) / 60 * 100) / 100);
  };

  // Helper function to format time for display (converts 23:59 to 00:00)
  const formatTimeForDisplay = (time: string): string => {
    return time === "00:00" ? "00:00 (Midnight)" : time;
  };

  // Booking form setup
  const form = useForm<InsertBooking>({
    resolver: zodResolver(insertBookingSchema),
    defaultValues: {
      date: dateString,
      rentalType: "Court Rental",
      courtNumbers: [],
      fromTime: "08:00",
      endTime: "09:00",
      totalHours: 1,
      renterName: "",
      contactNumber: "",
      numberOfPlayers: 2,
      totalRentalFee: "400",
      totalEntranceFee: "100",
      regularPaddleQty: 0,
      brandedPaddleQty: 0,
      lockerQty: 0,
      tshirtQty: 0,
      tshirtAmount: "0.00",
      ballQty: 0,
      ballAmount: "0.00",
      totalAmountToPay: "500",
      paymentStatus: "Pending",
      paymentMethod: "Cash",
      referenceNo: "",
      paymentReceivedBy: "Landy",
      notes: "",
      status: "active",
    },
  });

  // Watch for changes in time fields to auto-calculate hours and fees
  const watchedFromTime = form.watch("fromTime");
  const watchedEndTime = form.watch("endTime");
  const watchedNumberOfPlayers = form.watch("numberOfPlayers");
  const watchedRentalType = form.watch("rentalType");
  const watchedCourtNumbers = form.watch("courtNumbers");
  const watchedRegularPaddleQty = form.watch("regularPaddleQty");
  const watchedBrandedPaddleQty = form.watch("brandedPaddleQty");
  const watchedLockerQty = form.watch("lockerQty");
  const watchedTshirtQty = form.watch("tshirtQty");
  const watchedTshirtAmount = form.watch("tshirtAmount");
  const watchedBallQty = form.watch("ballQty");
  const watchedBallAmount = form.watch("ballAmount");
  
  // Watch for manual changes in fee fields
  const watchedTotalRentalFee = form.watch("totalRentalFee");
  const watchedTotalEntranceFee = form.watch("totalEntranceFee");

  // Helper function to calculate rental fee based on rental type, time, and number of courts
  const calculateRentalFee = (rentalType: string, fromTime: string, endTime: string, hours: number, courtNumbers: string[]): number => {
    if (rentalType === "Court Rental") {
      const numberOfCourts = courtNumbers.length;
      return numberOfCourts * hours * 400; // 400 per hour per court
    }
    return 0; // No rental fee for other types
  };

  // Helper function to calculate entrance fee based on rental type and time
  const calculateEntranceFee = (rentalType: string, fromTime: string, endTime: string, numberOfPlayers: number): number => {
    if (rentalType === "Court Rental") {
      return numberOfPlayers * 50; // 50 per player for Court Rental
    } else if (rentalType === "Open Play") {
      const fromMinutes = timeToMinutes(fromTime);
      let endMinutes = timeToMinutes(endTime);
      
      // Handle 00:00 as next day midnight
      if (endTime === "00:00") {
        endMinutes = 24 * 60;
      }
      
      // Check if time falls within morning period (7:00-12:00)
      const morningStart = timeToMinutes("07:00");
      const morningEnd = timeToMinutes("12:00");
      
      // Check if time falls within evening period (16:00-00:00)
      const eveningStart = timeToMinutes("16:00");
      const eveningEnd = 24 * 60; // Midnight
      
      // If booking spans both periods or neither, default to higher rate
      if ((fromMinutes >= morningStart && fromMinutes < morningEnd) && 
          (endMinutes <= morningEnd)) {
        return numberOfPlayers * 150; // Morning rate: 150 per player
      } else if ((fromMinutes >= eveningStart && fromMinutes < eveningEnd)) {
        return numberOfPlayers * 250; // Evening rate: 250 per player
      } else {
        // If it spans multiple periods or falls outside defined periods, use higher rate
        return numberOfPlayers * 250;
      }
    } else if (rentalType === "Beginners Clinic") {
      return numberOfPlayers * 350; // 350 per player
    } else if (rentalType === "Private Coaching") {
      return numberOfPlayers * 750; // 750 per player
    }
    return 0;
  };

  // Auto-calculate values based on current form state
  const calculatedHours = calculateHours(watchedFromTime, watchedEndTime);
  const baseRentalFee = calculateRentalFee(watchedRentalType, watchedFromTime, watchedEndTime, calculatedHours, watchedCourtNumbers);
  const calculatedEntranceFee = calculateEntranceFee(watchedRentalType, watchedFromTime, watchedEndTime, watchedNumberOfPlayers);
  
  // Calculate additional rental fees (with defaults to prevent NaN)
  const calculatedRegularPaddleFee = (watchedRegularPaddleQty || 0) * 50;
  const calculatedBrandedPaddleFee = (watchedBrandedPaddleQty || 0) * 100;
  const calculatedLockerFee = (watchedLockerQty || 0) * 50;
  
  // Calculate add-on fees
  const tshirtTotalAmount = parseFloat(watchedTshirtAmount || "0") || 0;
  const ballTotalAmount = parseFloat(watchedBallAmount || "0") || 0;
  
  // Keep base rental fee separate from additional items
  const calculatedRentalFee = baseRentalFee || 0;
  
  // Calculate total of additional rental items and add-ons
  const totalAdditionalFees = calculatedRegularPaddleFee + calculatedBrandedPaddleFee + calculatedLockerFee + tshirtTotalAmount + ballTotalAmount;
  
  // Calculate total amount to pay - use manual values if available, otherwise use calculated
  const currentRentalFee = parseFloat(watchedTotalRentalFee || "0") || calculatedRentalFee || 0;
  const currentEntranceFee = parseFloat(watchedTotalEntranceFee || "0") || calculatedEntranceFee || 0;
  const totalAmountToPay = currentRentalFee + currentEntranceFee + totalAdditionalFees;

  // Auto-update calculated values when dependencies change
  useEffect(() => {
    form.setValue("totalHours", calculatedHours);
    form.setValue("totalRentalFee", calculatedRentalFee.toString());
  }, [watchedFromTime, watchedEndTime, watchedRentalType, watchedCourtNumbers, watchedRegularPaddleQty, watchedBrandedPaddleQty, watchedLockerQty, watchedTshirtQty, watchedTshirtAmount, watchedBallQty, watchedBallAmount, calculatedHours, calculatedRentalFee, form]);

  useEffect(() => {
    form.setValue("totalEntranceFee", calculatedEntranceFee.toString());
  }, [watchedFromTime, watchedEndTime, watchedRentalType, watchedNumberOfPlayers, calculatedEntranceFee, form]);

  // Auto-update total amount to pay whenever any fee fields change
  useEffect(() => {
    form.setValue("totalAmountToPay", totalAmountToPay.toString());
  }, [totalAmountToPay, form]);

  const createBookingMutation = useMutation({
    mutationFn: (data: InsertBooking) => apiRequest("POST", "/api/bookings", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/by-date"] });
      setIsBookingModalOpen(false);
      form.reset();
      toast({
        title: "Booking created",
        description: "The booking has been successfully created.",
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.error || "The schedule selected has conflict in the current schedule, please change and save it again";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const updateBookingMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertBooking> }) => 
      apiRequest("PUT", `/api/bookings/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/by-date"] });
      setIsBookingModalOpen(false);
      setIsEditMode(false);
      setEditingBooking(null);
      form.reset();
      toast({
        title: "Booking updated",
        description: "The booking has been successfully updated.",
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.error || "The schedule selected has conflict in the current schedule, please change and save it again";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertBooking) => {
    if (isEditMode && editingBooking) {
      updateBookingMutation.mutate({ id: editingBooking.id, data });
    } else {
      createBookingMutation.mutate(data);
    }
  };

  const openCreateModal = () => {
    setIsEditMode(false);
    setEditingBooking(null);
    form.reset({
      date: dateString,
      rentalType: "Court Rental",
      courtNumbers: [],
      fromTime: "08:00",
      endTime: "09:00",
      totalHours: 1,
      renterName: "",
      numberOfPlayers: 2,
      maxPlayers: 8,
      isFree: false,
      sessionPrice: "150.00",
      allowWaitlist: true,
      totalRentalFee: "400",
      totalEntranceFee: "100",
      regularPaddleQty: 0,
      brandedPaddleQty: 0,
      lockerQty: 0,
      totalAmountToPay: "500",
      paymentStatus: "Pending",
      paymentMethod: "Cash",
      referenceNo: "",
      paymentReceivedBy: "Landy",
      notes: "",
      status: "active",
    });
    setIsBookingModalOpen(true);
  };

  const openEditModal = (booking: Booking) => {
    setIsEditMode(true);
    setEditingBooking(booking);
    form.reset({
      date: booking.date,
      rentalType: booking.rentalType,
      courtNumbers: booking.courtNumbers,
      fromTime: booking.fromTime,
      endTime: booking.endTime,
      totalHours: booking.totalHours,
      renterName: booking.renterName,
      numberOfPlayers: booking.numberOfPlayers,
      maxPlayers: booking.maxPlayers || 8,
      isFree: booking.isFree || false,
      sessionPrice: booking.sessionPrice || "150.00",
      allowWaitlist: booking.allowWaitlist || true,
      totalRentalFee: booking.totalRentalFee,
      totalEntranceFee: booking.totalEntranceFee,
      regularPaddleQty: booking.regularPaddleQty || 0,
      brandedPaddleQty: booking.brandedPaddleQty || 0,
      lockerQty: booking.lockerQty || 0,
      tshirtQty: booking.tshirtQty || 0,
      tshirtAmount: booking.tshirtAmount || "0.00",
      ballQty: booking.ballQty || 0,
      ballAmount: booking.ballAmount || "0.00",
      totalAmountToPay: booking.totalAmountToPay || "0",
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
      referenceNo: booking.referenceNo || "",
      paymentReceivedBy: booking.paymentReceivedBy,
      notes: booking.notes || "",
      status: booking.status || "active",
    });
    setIsBookingModalOpen(true);
  };

  const onAddBooking = (court: string, time: string) => {
    // Calculate end time (default to 1 hour, handle boundary case)
    const [hours] = time.split(':').map(Number);
    let endTime: string;
    if (hours >= 23) {
      // Handle end-of-day boundary case - use 00:00 for midnight
      endTime = "00:00";
    } else {
      const endHour = hours + 1;
      endTime = `${endHour.toString().padStart(2, '0')}:00`;
    }
    
    setIsEditMode(false);
    setEditingBooking(null);
    form.reset({
      date: dateString,
      rentalType: "Court Rental",
      courtNumbers: [court],
      fromTime: time,
      endTime: endTime,
      totalHours: 1,
      renterName: "",
      numberOfPlayers: 2,
      totalRentalFee: "400",
      totalEntranceFee: "100",
      regularPaddleQty: 0,
      brandedPaddleQty: 0,
      lockerQty: 0,
      tshirtQty: 0,
      tshirtAmount: "0.00",
      ballQty: 0,
      ballAmount: "0.00",
      totalAmountToPay: "500",
      paymentStatus: "Pending",
      paymentMethod: "Cash",
      referenceNo: "",
      paymentReceivedBy: "Landy",
      notes: "",
      status: "active",
    });
    setIsBookingModalOpen(true);
  };

  const cancelBooking = async (bookingId: string) => {
    try {
      await apiRequest("PUT", `/api/bookings/${bookingId}`, { status: "cancelled" });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/by-date"] });
      toast({
        title: "Booking cancelled",
        description: "The booking has been cancelled and removed from the calendar.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to cancel booking. Please try again.",
        variant: "destructive",
      });
    }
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
          <div className="flex items-center gap-3">
            <Link href="/open-play">
              <Button variant="outline" className="gap-2" data-testid="button-open-play-management">
                <Users className="h-4 w-4" />
                Open Play Management
              </Button>
            </Link>
            {user?.role === "System Admin" && (
              <Link href="/users">
                <Button variant="outline" className="gap-2" data-testid="button-user-management">
                  <Settings className="h-4 w-4" />
                  User Management
                </Button>
              </Link>
            )}
            <Button 
              className="gap-2" 
              data-testid="button-new-booking"
              onClick={openCreateModal}
            >
              <Plus className="h-4 w-4" />
              New Booking
            </Button>
            <Button 
              variant="outline" 
              className="gap-2" 
              data-testid="button-logout"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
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
                
                <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-center hover:bg-muted/50 flex flex-col items-center p-4 min-w-[200px] h-auto"
                      data-testid="button-date-picker"
                    >
                      <h2 className="text-xl font-semibold" data-testid="text-selected-date">
                        {format(selectedDate, "EEEE, MMMM dd, yyyy")}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {activeSelectedDateBookings.length} active booking{activeSelectedDateBookings.length !== 1 ? 's' : ''} scheduled
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 opacity-70">
                        Click to select date
                      </p>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="center">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => {
                        if (date) {
                          setSelectedDate(date);
                          setIsDatePickerOpen(false);
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                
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
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
              <CardTitle className="text-sm font-medium">Monthly Sales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-monthly-sales">PHP {monthlySales.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">{format(new Date(), "MMMM yyyy")}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Selected Date Bookings</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-selected-date-bookings">{activeSelectedDateBookings.length}</div>
              <p className="text-xs text-muted-foreground">{format(selectedDate, "MMM dd, yyyy")}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Selected Date Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-selected-date-revenue">PHP {selectedDateRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Total amount paid</p>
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
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Selected Date Bookings
                    </CardTitle>
                    <CardDescription>
                      {format(selectedDate, "EEEE, MMMM dd, yyyy")}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Filter by renter name..."
                        value={filterByRenter}
                        onChange={(e) => setFilterByRenter(e.target.value)}
                        className="pl-8 w-64"
                        data-testid="input-filter-renter"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading bookings...</div>
                ) : selectedDateBookings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {filterByRenter ? "No bookings found matching your search" : "No bookings scheduled for this date"}
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[100px]">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleSort("time")}
                              className="h-auto p-0 hover:bg-transparent"
                              data-testid="sort-time"
                            >
                              Time
                              <ArrowUpDown className="ml-2 h-4 w-4" />
                            </Button>
                          </TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Courts</TableHead>
                          <TableHead>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleSort("renter")}
                              className="h-auto p-0 hover:bg-transparent"
                              data-testid="sort-renter"
                            >
                              Renter
                              <ArrowUpDown className="ml-2 h-4 w-4" />
                            </Button>
                          </TableHead>
                          <TableHead>Players</TableHead>
                          <TableHead>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleSort("amount")}
                              className="h-auto p-0 hover:bg-transparent"
                              data-testid="sort-amount"
                            >
                              Total Amount Paid
                              <ArrowUpDown className="ml-2 h-4 w-4" />
                            </Button>
                          </TableHead>
                          <TableHead>Payment Status</TableHead>
                          <TableHead>Created By</TableHead>
                          <TableHead>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleSort("created")}
                              className="h-auto p-0 hover:bg-transparent"
                              data-testid="sort-created"
                            >
                              Created Date
                              <ArrowUpDown className="ml-2 h-4 w-4" />
                            </Button>
                          </TableHead>
                          <TableHead>Last Updated By</TableHead>
                          <TableHead>Last Updated Date</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedDateBookings.map((booking: Booking) => (
                          <TableRow 
                            key={booking.id}
                            className={booking.status === "cancelled" ? "opacity-60" : ""}
                            data-testid={`row-booking-${booking.id}`}
                          >
                            <TableCell className="font-medium">
                              {booking.fromTime} - {booking.endTime}
                            </TableCell>
                            <TableCell>
                              <Badge 
                                className={RENTAL_TYPE_COLORS[booking.rentalType as keyof typeof RENTAL_TYPE_COLORS]}
                                data-testid={`badge-rental-type-${booking.id}`}
                              >
                                {booking.rentalType}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {booking.courtNumbers.join(", ")}
                            </TableCell>
                            <TableCell className="font-medium" data-testid={`text-renter-${booking.id}`}>
                              {booking.renterName}
                            </TableCell>
                            <TableCell>
                              {booking.numberOfPlayers}
                            </TableCell>
                            <TableCell className="font-medium">
                              PHP {parseFloat(booking.totalAmountToPay).toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge 
                                  className={PAYMENT_STATUS_COLORS[booking.paymentStatus as keyof typeof PAYMENT_STATUS_COLORS]}
                                  data-testid={`badge-payment-status-${booking.id}`}
                                >
                                  {booking.paymentStatus}
                                </Badge>
                                {booking.status === "cancelled" && (
                                  <Badge 
                                    className={BOOKING_STATUS_COLORS.cancelled}
                                    data-testid={`badge-booking-status-${booking.id}`}
                                  >
                                    Cancelled
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">
                              {booking.createdBy || "N/A"}
                            </TableCell>
                            <TableCell className="text-sm">
                              {booking.createdAt ? format(new Date(booking.createdAt), "MMM dd, yyyy HH:mm") : "N/A"}
                            </TableCell>
                            <TableCell className="text-sm">
                              {booking.lastUpdatedBy || "N/A"}
                            </TableCell>
                            <TableCell className="text-sm">
                              {booking.updatedDate ? format(new Date(booking.updatedDate), "MMM dd, yyyy HH:mm") : "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEditModal(booking)}
                                  data-testid={`button-edit-${booking.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      data-testid={`button-cancel-${booking.id}`}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent data-testid="dialog-cancel-confirmation">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to cancel this booking for {booking.renterName}? 
                                        This action will remove it from the calendar but keep it in the dashboard for record-keeping.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel data-testid="button-cancel-dialog-cancel">Cancel</AlertDialogCancel>
                                      <AlertDialogAction 
                                        onClick={() => cancelBooking(booking.id)}
                                        data-testid="button-cancel-dialog-confirm"
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Yes, Cancel Booking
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
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarView selectedDate={selectedDate} onEditBooking={openEditModal} onAddBooking={onAddBooking} />
          </TabsContent>
        </Tabs>

        {/* Booking Modal */}
        <Dialog open={isBookingModalOpen} onOpenChange={setIsBookingModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-new-booking">
            <DialogHeader>
              <DialogTitle>{isEditMode ? "Edit Booking" : "Create New Booking"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Information Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <h3 className="text-lg font-semibold text-foreground">Basic Information</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rentalType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rental Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-rental-type">
                                <SelectValue placeholder="Select rental type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {RENTAL_TYPES.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="courtNumbers"
                    render={() => (
                      <FormItem>
                        <FormLabel>Courts</FormLabel>
                        <div className="grid grid-cols-3 gap-2">
                          {COURT_NUMBERS.map((court) => (
                            <FormField
                              key={court}
                              control={form.control}
                              name="courtNumbers"
                              render={({ field }) => {
                                return (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(court)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, court])
                                            : field.onChange(
                                                field.value?.filter((value) => value !== court)
                                              );
                                        }}
                                        data-testid={`checkbox-court-${court}`}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal">
                                      {court}
                                    </FormLabel>
                                  </FormItem>
                                );
                              }}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="fromTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>From Time</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-from-time">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {FROM_TIME_SLOTS.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="endTime"
                      render={({ field }) => {
                        // Filter end time options based on from time
                        const fromTimeIndex = FROM_TIME_SLOTS.indexOf(watchedFromTime as any);
                        const availableEndTimes = fromTimeIndex >= 0 
                          ? TO_TIME_SLOTS.filter(time => {
                              const fromMinutes = timeToMinutes(watchedFromTime);
                              const endMinutes = time === "00:00" ? 24 * 60 : timeToMinutes(time);
                              return endMinutes > fromMinutes;
                            })
                          : TO_TIME_SLOTS;
                        
                        return (
                          <FormItem>
                            <FormLabel>To Time</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-end-time">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {availableEndTimes.map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {time === "00:00" ? "00:00 (Midnight)" : time}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                    <FormField
                      control={form.control}
                      name="totalHours"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Hours <span className="text-xs text-muted-foreground">(Auto-calculated)</span></FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              {...field}
                              value={calculatedHours}
                              readOnly
                              className="bg-muted"
                              data-testid="input-total-hours"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Renter Information Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <h3 className="text-lg font-semibold text-foreground">Renter Information</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="renterName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Renter Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-renter-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="numberOfPlayers"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Players</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="1" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="input-number-of-players"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="contactNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contact Number <span className="text-xs text-muted-foreground">(Optional)</span></FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. +63 9XX XXX XXXX" {...field} data-testid="input-contact-number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div></div> {/* Empty div for grid alignment */}
                  </div>
                </div>

                {/* Open Play Settings Section - Only show for Open Play */}
                {watchedRentalType === "Open Play" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                      <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
                      <h3 className="text-lg font-semibold text-foreground">Open Play Settings</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="maxPlayers"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Players</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="1" 
                                max="20"
                                {...field} 
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                data-testid="input-max-players"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="allowWaitlist"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                              <FormLabel>Allow Waitlist</FormLabel>
                              <div className="text-sm text-muted-foreground">
                                Allow players to join waitlist when full
                              </div>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-allow-waitlist"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="isFree"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                              <FormLabel>Free Session</FormLabel>
                              <div className="text-sm text-muted-foreground">
                                No payment required for registration
                              </div>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-is-free"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      {!form.watch("isFree") && (
                        <FormField
                          control={form.control}
                          name="sessionPrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Session Price (PHP per player)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  step="0.01"
                                  min="0"
                                  {...field} 
                                  data-testid="input-session-price"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Fee Summary Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <h3 className="text-lg font-semibold text-foreground">Fee Summary</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="totalRentalFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Rental Fee (Court Rental: PHP 400/hour)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                {...field} 
                                data-testid="input-rental-fee"
                                placeholder={`Auto: PHP ${calculatedRentalFee}`}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-1 top-1 h-6 px-2 text-xs"
                                onClick={() => field.onChange(calculatedRentalFee.toString())}
                              >
                                Auto
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="totalEntranceFee"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Entrance Fee (Beginners Clinic: 350/player, Private Coaching: 750/player, Open Play: 150/player 7AM-12NN, 250/player 4PM-12MN)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                {...field} 
                                data-testid="input-entrance-fee"
                                placeholder={`Auto: PHP ${calculatedEntranceFee}`}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-1 top-1 h-6 px-2 text-xs"
                                onClick={() => field.onChange(calculatedEntranceFee.toString())}
                              >
                                Auto
                              </Button>
                            </div>
                          </FormControl>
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
                      control={form.control}
                      name="regularPaddleQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Paddle (PHP 50 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              data-testid="input-regular-paddle"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="brandedPaddleQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Branded Paddle (PHP 100 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              data-testid="input-branded-paddle"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lockerQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Locker (PHP 50 each)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              data-testid="input-locker"
                            />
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
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-muted-foreground">T-shirts</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          control={form.control}
                          name="tshirtQty"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  {...field} 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-tshirt-qty"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="tshirtAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Amount (PHP)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  step="0.01"
                                  {...field} 
                                  onChange={(e) => field.onChange(e.target.value)}
                                  data-testid="input-tshirt-amount"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-muted-foreground">Balls</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          control={form.control}
                          name="ballQty"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  {...field} 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                  data-testid="input-ball-qty"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="ballAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Total Amount (PHP)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  step="0.01"
                                  {...field} 
                                  onChange={(e) => field.onChange(e.target.value)}
                                  data-testid="input-ball-amount"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Total Additional Fees Display */}
                  {(calculatedRegularPaddleFee > 0 || calculatedBrandedPaddleFee > 0 || calculatedLockerFee > 0 || tshirtTotalAmount > 0 || ballTotalAmount > 0) && (
                    <div className="bg-muted/30 p-4 rounded-lg">
                      <h4 className="font-medium mb-2">Additional Fees Summary:</h4>
                      <div className="space-y-1 text-sm">
                        {calculatedRegularPaddleFee > 0 && <div>Regular Paddles: PHP {calculatedRegularPaddleFee}</div>}
                        {calculatedBrandedPaddleFee > 0 && <div>Branded Paddles: PHP {calculatedBrandedPaddleFee}</div>}
                        {calculatedLockerFee > 0 && <div>Lockers: PHP {calculatedLockerFee}</div>}
                        {tshirtTotalAmount > 0 && <div>T-shirts: PHP {tshirtTotalAmount.toFixed(2)}</div>}
                        {ballTotalAmount > 0 && <div>Balls: PHP {ballTotalAmount.toFixed(2)}</div>}
                        <div className="font-semibold pt-2 border-t border-border/50">
                          Total Additional: PHP {totalAdditionalFees.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Total Amount to Pay */}
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-primary">Total Amount to Pay:</h3>
                    <div className="text-2xl font-bold text-primary" data-testid="text-total-amount">
                      PHP {totalAmountToPay.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-2">
                    {calculatedRentalFee > 0 && `Rental Fee: PHP ${calculatedRentalFee}`}
                    {calculatedRentalFee > 0 && calculatedEntranceFee > 0 && ` + `}
                    {calculatedEntranceFee > 0 && `Entrance Fee: PHP ${calculatedEntranceFee}`}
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
                      control={form.control}
                      name="paymentStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-payment-status">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PAYMENT_STATUS.map((status) => (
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
                      control={form.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-payment-method">
                                <SelectValue />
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
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="referenceNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference Number</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ""} data-testid="input-reference-no" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="paymentReceivedBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Received By</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-payment-received-by">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PAYMENT_RECEIVED_BY.map((person) => (
                                <SelectItem key={person} value={person}>
                                  {person}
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

                {/* Additional Notes Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <h3 className="text-lg font-semibold text-foreground">Additional Notes</h3>
                  </div>
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea {...field} value={field.value || ""} data-testid="textarea-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsBookingModalOpen(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createBookingMutation.isPending}
                    data-testid="button-create-booking"
                  >
                    {isEditMode ? "Update Booking" : "Create Booking"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}