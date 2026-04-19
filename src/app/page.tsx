"use client";

import { useEffect, useState } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Resource {
    id: string;
    name: string;
    type: string;
    capacity: number;
    createdAt: string;
}

interface Booking {
    id: string;
    resourceId: string;
    requestedBy: string;
    bookingDate: string;
    startTime: string;
    endTime: string;
    status: string;
    createdAt: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const normalizeDateKey = (dateValue: string) => {
    if (!dateValue) return "";
    return dateValue.includes("T") ? dateValue.split("T")[0] : dateValue;
};

const isTimeOverlapping = (
    startA: string,
    endA: string,
    startB: string,
    endB: string,
) => {
    return startA < endB && endA > startB;
};

const toMinute = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
};

const getApiErrorMessage = async (response: Response) => {
    try {
        const data = await response.json();
        return data?.message || "Request failed";
    } catch {
        return "Request failed";
    }
};

export default function Home() {
    const [resources, setResources] = useState<Resource[]>([]);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [newResource, setNewResource] = useState({
        name: "",
        type: "",
        capacity: "1",
    });
    const [newBooking, setNewBooking] = useState({
        resource_id: "",
        requested_by: "",
        booking_date: "",
        start_time: "09:00",
        end_time: "12:00",
    });

    const hasBookingConflict =
        !!newBooking.resource_id &&
        !!newBooking.booking_date &&
        !!newBooking.start_time &&
        !!newBooking.end_time &&
        bookings.some(
            (booking) =>
                booking.resourceId === newBooking.resource_id &&
                normalizeDateKey(booking.bookingDate) ===
                    normalizeDateKey(newBooking.booking_date) &&
                isTimeOverlapping(
                    newBooking.start_time,
                    newBooking.end_time,
                    booking.startTime,
                    booking.endTime,
                ),
        );

    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");
            const [resRes, bookRes] = await Promise.all([
                fetch(`${API_URL}/resources`),
                fetch(`${API_URL}/bookings`),
            ]);

            if (resRes.ok) {
                const data = await resRes.json();
                setResources(data?.data || []);
            }
            if (bookRes.ok) {
                const data = await bookRes.json();
                setBookings(data?.data || []);
            }
        } catch (err) {
            setError("Failed to fetch data");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const initData = async () => {
            await fetchData();
        };
        initData();
    }, []);

    const handleCreateResource = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setError("");
            setSuccess("");
            const response = await fetch(`${API_URL}/resources`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newResource,
                    capacity: parseInt(newResource.capacity),
                }),
            });

            if (response.ok) {
                setSuccess("Resource created successfully!");
                setNewResource({ name: "", type: "", capacity: "1" });
                fetchData();
                setTimeout(() => setSuccess(""), 3000);
            }
        } catch (err) {
            setError("Failed to create resource");
            console.error(err);
        }
    };

    const handleCreateBooking = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!newBooking.resource_id) {
            setError("একটি resource select করুন");
            return;
        }

        if (!newBooking.booking_date) {
            setError("Booking date select করুন");
            return;
        }

        const startMinute = toMinute(newBooking.start_time);
        const endMinute = toMinute(newBooking.end_time);

        if (
            startMinute < 9 * 60 ||
            endMinute > 16 * 60 ||
            startMinute % 60 !== 0 ||
            endMinute % 60 !== 0
        ) {
            setError(
                "Booking time 09:00 থেকে 16:00 এর মধ্যে 1-hour aligned হতে হবে",
            );
            return;
        }

        if (newBooking.start_time >= newBooking.end_time) {
            setError("Start time অবশ্যই end time এর আগে হতে হবে");
            return;
        }

        if (hasBookingConflict) {
            setError(
                "এই resource এই date/time এ already booked আছে। অন্য time অথবা resource select করুন।",
            );
            return;
        }

        try {
            setError("");
            setSuccess("");
            const response = await fetch(`${API_URL}/bookings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newBooking),
            });

            if (response.ok) {
                setSuccess("Booking created successfully!");
                setNewBooking({
                    resource_id: "",
                    requested_by: "",
                    booking_date: "",
                    start_time: "09:00",
                    end_time: "12:00",
                });
                fetchData();
                setTimeout(() => setSuccess(""), 3000);
                return;
            }

            const apiMessage = await getApiErrorMessage(response);
            setError(apiMessage);
        } catch (err) {
            setError("Failed to create booking");
            console.error(err);
        }
    };

    const handleDeleteBooking = async (id: string) => {
        try {
            setError("");
            const response = await fetch(`${API_URL}/bookings/${id}`, {
                method: "DELETE",
            });
            if (response.ok) {
                setSuccess("Booking cancelled successfully!");
                fetchData();
                setTimeout(() => setSuccess(""), 3000);
            }
        } catch (err) {
            setError("Failed to delete booking");
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin h-12 w-12 border-4 border-indigo-600 border-t-transparent rounded-full mb-4 mx-auto"></div>
                    <p className="text-gray-600 text-lg">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
                        SpaceSync
                    </h1>
                    <p className="text-gray-600 text-lg">
                        Manage your resources and bookings efficiently
                    </p>
                </div>

                {/* Alert Messages */}
                {error && (
                    <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg animate-in">
                        ❌ {error}
                    </div>
                )}
                {success && (
                    <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg animate-in">
                        ✅ {success}
                    </div>
                )}

                {/* Main Tabs */}
                <Tabs defaultValue="resources" className="w-full">
                    <TabsList className="grid w-full max-w-md grid-cols-3">
                        <TabsTrigger value="resources">
                            📦 Resources
                        </TabsTrigger>
                        <TabsTrigger value="bookings">📅 Bookings</TabsTrigger>
                        <TabsTrigger value="analytics">
                            📊 Analytics
                        </TabsTrigger>
                    </TabsList>

                    {/* RESOURCES TAB */}
                    <TabsContent value="resources" className="space-y-6 mt-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Create Resource Form */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Create New Resource</CardTitle>
                                    <CardDescription>
                                        Add a new resource to the system
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={handleCreateResource}
                                        className="space-y-5"
                                    >
                                        <div className="space-y-2">
                                            <Label htmlFor="name">
                                                Resource Name
                                            </Label>
                                            <Input
                                                id="name"
                                                placeholder="e.g., Conference Room A"
                                                value={newResource.name}
                                                onChange={(e) =>
                                                    setNewResource({
                                                        ...newResource,
                                                        name: e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="type">Type</Label>
                                            <Select
                                                value={newResource.type}
                                                onValueChange={(value) =>
                                                    value &&
                                                    setNewResource({
                                                        ...newResource,
                                                        type: value,
                                                    })
                                                }
                                            >
                                                <SelectTrigger id="type">
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="conference_room">
                                                        Conference Room
                                                    </SelectItem>
                                                    <SelectItem value="office">
                                                        Office
                                                    </SelectItem>
                                                    <SelectItem value="meeting_room">
                                                        Meeting Room
                                                    </SelectItem>
                                                    <SelectItem value="laboratory">
                                                        Laboratory
                                                    </SelectItem>
                                                    <SelectItem value="other">
                                                        Other
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="capacity">
                                                Capacity
                                            </Label>
                                            <Input
                                                id="capacity"
                                                type="number"
                                                value={newResource.capacity}
                                                onChange={(e) =>
                                                    setNewResource({
                                                        ...newResource,
                                                        capacity:
                                                            e.target.value,
                                                    })
                                                }
                                                min="1"
                                                required
                                            />
                                        </div>

                                        <Button
                                            type="submit"
                                            className="w-full"
                                        >
                                            ➕ Add Resource
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            {/* Resources List */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Available Resources</CardTitle>
                                    <CardDescription>
                                        {resources.length} resources in total
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4 max-h-96 overflow-y-auto">
                                        {resources.length === 0 ? (
                                            <p className="text-gray-500 text-center py-8">
                                                No resources yet. Create one to
                                                get started!
                                            </p>
                                        ) : (
                                            resources.map((resource) => (
                                                <Card
                                                    key={resource.id}
                                                    className="p-4"
                                                >
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {resource.name}
                                                        </h3>
                                                        <Badge variant="secondary">
                                                            {resource.type.replace(
                                                                /_/g,
                                                                " ",
                                                            )}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-gray-600 text-sm">
                                                        👥 Capacity:{" "}
                                                        {resource.capacity}{" "}
                                                        people
                                                    </p>
                                                    <p className="text-gray-500 text-xs mt-2">
                                                        Created:{" "}
                                                        {new Date(
                                                            resource.createdAt,
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </Card>
                                            ))
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* BOOKINGS TAB */}
                    <TabsContent value="bookings" className="space-y-6 mt-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Create Booking Form */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Book a Resource</CardTitle>
                                    <CardDescription>
                                        Create a new booking
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={handleCreateBooking}
                                        className="space-y-5"
                                    >
                                        <div className="space-y-2">
                                            <Label htmlFor="resource-select">
                                                Select Resource
                                            </Label>
                                            <Select
                                                value={newBooking.resource_id}
                                                onValueChange={(value) =>
                                                    value &&
                                                    setNewBooking({
                                                        ...newBooking,
                                                        resource_id: value,
                                                    })
                                                }
                                            >
                                                <SelectTrigger id="resource-select">
                                                    <SelectValue placeholder="Choose a resource..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {resources.map((r) => (
                                                        <SelectItem
                                                            key={r.id}
                                                            value={r.id}
                                                        >
                                                            {r.name} (
                                                            {r.type.replace(
                                                                /_/g,
                                                                " ",
                                                            )}
                                                            )
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="requested-by">
                                                Requested By
                                            </Label>
                                            <Input
                                                id="requested-by"
                                                placeholder="Your name"
                                                value={newBooking.requested_by}
                                                onChange={(e) =>
                                                    setNewBooking({
                                                        ...newBooking,
                                                        requested_by:
                                                            e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="booking-date">
                                                Date
                                            </Label>
                                            <Input
                                                id="booking-date"
                                                type="date"
                                                value={newBooking.booking_date}
                                                onChange={(e) =>
                                                    setNewBooking({
                                                        ...newBooking,
                                                        booking_date:
                                                            e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="start-time">
                                                    Start Time
                                                </Label>
                                                <Input
                                                    id="start-time"
                                                    type="time"
                                                    step="3600"
                                                    min="09:00"
                                                    max="15:00"
                                                    value={
                                                        newBooking.start_time
                                                    }
                                                    onChange={(e) =>
                                                        setNewBooking({
                                                            ...newBooking,
                                                            start_time:
                                                                e.target.value,
                                                        })
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="end-time">
                                                    End Time
                                                </Label>
                                                <Input
                                                    id="end-time"
                                                    type="time"
                                                    step="3600"
                                                    min="10:00"
                                                    max="16:00"
                                                    value={newBooking.end_time}
                                                    onChange={(e) =>
                                                        setNewBooking({
                                                            ...newBooking,
                                                            end_time:
                                                                e.target.value,
                                                        })
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <Button
                                            type="submit"
                                            className="w-full"
                                            variant="default"
                                            disabled={hasBookingConflict}
                                        >
                                            📅 Create Booking
                                        </Button>
                                        {hasBookingConflict && (
                                            <p className="text-sm text-red-600">
                                                Same resource এ same date/time এ
                                                duplicate booking করা যাবে না।
                                            </p>
                                        )}
                                    </form>
                                </CardContent>
                            </Card>

                            {/* Bookings List */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Active Bookings</CardTitle>
                                    <CardDescription>
                                        {bookings.length} bookings total
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4 max-h-96 overflow-y-auto">
                                        {bookings.length === 0 ? (
                                            <p className="text-gray-500 text-center py-8">
                                                No bookings yet. Create one!
                                            </p>
                                        ) : (
                                            bookings.map((booking) => (
                                                <Card
                                                    key={booking.id}
                                                    className="p-4"
                                                >
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div>
                                                            <h3 className="text-lg font-semibold text-gray-900">
                                                                {resources.find(
                                                                    (r) =>
                                                                        r.id ===
                                                                        booking.resourceId,
                                                                )?.name ||
                                                                    "Unknown"}
                                                            </h3>
                                                            <p className="text-gray-600 text-sm">
                                                                📝{" "}
                                                                {
                                                                    booking.requestedBy
                                                                }
                                                            </p>
                                                        </div>
                                                        <Badge
                                                            variant={
                                                                booking.status ===
                                                                "Confirmed"
                                                                    ? "default"
                                                                    : "secondary"
                                                            }
                                                        >
                                                            {booking.status}
                                                        </Badge>
                                                    </div>
                                                    <div className="text-sm text-gray-600 mb-3">
                                                        📆{" "}
                                                        {new Date(
                                                            booking.bookingDate,
                                                        ).toLocaleDateString()}{" "}
                                                        • ⏰ {booking.startTime}{" "}
                                                        - {booking.endTime}
                                                    </div>
                                                    <Button
                                                        onClick={() =>
                                                            handleDeleteBooking(
                                                                booking.id,
                                                            )
                                                        }
                                                        variant="destructive"
                                                        size="sm"
                                                        className="w-full"
                                                    >
                                                        ❌ Cancel
                                                    </Button>
                                                </Card>
                                            ))
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* ANALYTICS TAB */}
                    <TabsContent value="analytics" className="space-y-6 mt-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        Total Resources
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-indigo-600">
                                        {resources.length}
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Active in system
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        Active Bookings
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-green-600">
                                        {bookings.length}
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Total bookings
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">
                                        Utilization
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-purple-600">
                                        {resources.length > 0
                                            ? Math.round(
                                                  (bookings.length /
                                                      resources.length) *
                                                      100,
                                              )
                                            : 0}
                                        %
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Booking rate
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Resource Summary */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Resource Summary</CardTitle>
                                <CardDescription>
                                    Overview of all resources and their bookings
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {resources.length === 0 ? (
                                        <p className="text-gray-500 text-center py-8">
                                            No resources available
                                        </p>
                                    ) : (
                                        resources.map((resource) => {
                                            const resourceBookings =
                                                bookings.filter(
                                                    (b) =>
                                                        b.resourceId ===
                                                        resource.id,
                                                );
                                            return (
                                                <Card
                                                    key={resource.id}
                                                    className="p-4"
                                                >
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {resource.name}
                                                        </h3>
                                                        <Badge>
                                                            {
                                                                resourceBookings.length
                                                            }{" "}
                                                            bookings
                                                        </Badge>
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-4 text-sm">
                                                        <div>
                                                            <p className="text-gray-500">
                                                                Type
                                                            </p>
                                                            <p className="font-medium text-gray-900 capitalize">
                                                                {resource.type.replace(
                                                                    /_/g,
                                                                    " ",
                                                                )}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-500">
                                                                Capacity
                                                            </p>
                                                            <p className="font-medium text-gray-900">
                                                                {
                                                                    resource.capacity
                                                                }{" "}
                                                                people
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-500">
                                                                Bookings
                                                            </p>
                                                            <p className="font-medium text-gray-900">
                                                                {
                                                                    resourceBookings.length
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                </Card>
                                            );
                                        })
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
