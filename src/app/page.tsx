'use client';

import { useEffect, useState } from 'react';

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

interface ResourceSchedule {
  id: string;
  resourceId: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function Home() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [schedules, setSchedules] = useState<ResourceSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'resources' | 'bookings' | 'schedules'>('resources');

  // Form states
  const [newResource, setNewResource] = useState({ name: '', type: '', capacity: 1 });
  const [newBooking, setNewBooking] = useState({
    resource_id: '',
    requested_by: '',
    booking_date: '',
    start_time: '09:00',
    end_time: '12:00',
  });

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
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
      setError('Failed to fetch data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Create Resource
  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newResource,
          capacity: parseInt(String(newResource.capacity)),
        }),
      });

      if (response.ok) {
        setNewResource({ name: '', type: '', capacity: 1 });
        fetchData();
      }
    } catch (err) {
      console.error('Failed to create resource', err);
    }
  };

  // Create Booking
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking),
      });

      if (response.ok) {
        setNewBooking({
          resource_id: '',
          requested_by: '',
          booking_date: '',
          start_time: '09:00',
          end_time: '12:00',
        });
        fetchData();
      }
    } catch (err) {
      console.error('Failed to create booking', err);
    }
  };

  // Delete Booking
  const handleDeleteBooking = async (id: string) => {
    try {
      const response = await fetch(`${API_URL}/bookings/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Failed to delete booking', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mb-4"></div>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
            Space Sync
          </h1>
          <p className="text-gray-600 text-lg">Manage your resources and bookings efficiently</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="mb-8 flex gap-2 flex-wrap">
          {['resources', 'bookings', 'schedules'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* RESOURCES TAB */}
        {activeTab === 'resources' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Create Resource Form */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Resource</h2>
              <form onSubmit={handleCreateResource} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Resource Name
                  </label>
                  <input
                    type="text"
                    value={newResource.name}
                    onChange={(e) => setNewResource({ ...newResource, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Conference Room A"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                  <select
                    value={newResource.type}
                    onChange={(e) => setNewResource({ ...newResource, type: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select Type</option>
                    <option value="conference_room">Conference Room</option>
                    <option value="office">Office</option>
                    <option value="meeting_room">Meeting Room</option>
                    <option value="laboratory">Laboratory</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Capacity</label>
                  <input
                    type="number"
                    value={newResource.capacity}
                    onChange={(e) => setNewResource({ ...newResource, capacity: parseInt(e.target.value) })}
                    required
                    min="1"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  ➕ Add Resource
                </button>
              </form>
            </div>

            {/* Resources List */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Resources</h2>
              <div className="space-y-4">
                {resources.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No resources yet. Create one to get started!</p>
                ) : (
                  resources.map((resource) => (
                    <div
                      key={resource.id}
                      className="p-4 border-2 border-indigo-100 rounded-lg hover:border-indigo-400 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{resource.name}</h3>
                        <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-medium">
                          {resource.type}
                        </span>
                      </div>
                      <p className="text-gray-600">👥 Capacity: {resource.capacity} people</p>
                      <p className="text-gray-500 text-sm mt-2">
                        Created: {new Date(resource.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {activeTab === 'bookings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Create Booking Form */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Book a Resource</h2>
              <form onSubmit={handleCreateBooking} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Resource
                  </label>
                  <select
                    value={newBooking.resource_id}
                    onChange={(e) => setNewBooking({ ...newBooking, resource_id: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Choose a resource...</option>
                    {resources.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Requested By
                  </label>
                  <input
                    type="text"
                    value={newBooking.requested_by}
                    onChange={(e) => setNewBooking({ ...newBooking, requested_by: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={newBooking.booking_date}
                    onChange={(e) => setNewBooking({ ...newBooking, booking_date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Time</label>
                    <input
                      type="time"
                      value={newBooking.start_time}
                      onChange={(e) => setNewBooking({ ...newBooking, start_time: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Time</label>
                    <input
                      type="time"
                      value={newBooking.end_time}
                      onChange={(e) => setNewBooking({ ...newBooking, end_time: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-green-600 text-white font-semibold py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  📅 Create Booking
                </button>
              </form>
            </div>

            {/* Bookings List */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Bookings</h2>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {bookings.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No bookings yet. Create one!</p>
                ) : (
                  bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="p-4 border-2 border-green-100 rounded-lg hover:border-green-400 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {resources.find((r) => r.id === booking.resourceId)?.name || 'Unknown'}
                          </h3>
                          <p className="text-gray-600">📝 {booking.requestedBy}</p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            booking.status === 'Confirmed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mb-3">
                        📆 {new Date(booking.bookingDate).toLocaleDateString()} • ⏰ {booking.startTime} - {booking.endTime}
                      </div>
                      <button
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="text-red-600 hover:text-red-800 font-medium text-sm"
                      >
                        ❌ Cancel Booking
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* SCHEDULES TAB */}
        {activeTab === 'schedules' && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">📊 Resource Schedules</h2>
            <p className="text-gray-600 mb-6">
              Schedules are automatically generated for the next 30 days. Bookings are synchronized with the schedule system.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {resources.map((resource) => {
                const resourceBookings = bookings.filter((b) => b.resourceId === resource.id);
                return (
                  <div
                    key={resource.id}
                    className="p-6 border-2 border-purple-100 rounded-lg hover:border-purple-400 transition-colors"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">{resource.name}</h3>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600">
                        📅 Total Bookings: <span className="font-semibold text-indigo-600">{resourceBookings.length}</span>
                      </p>
                      <p className="text-sm text-gray-600">
                        👥 Capacity: <span className="font-semibold text-indigo-600">{resource.capacity}</span>
                      </p>
                      <p className="text-sm text-gray-600">
                        📍 Type: <span className="font-semibold text-indigo-600 capitalize">{resource.type.replace('_', ' ')}</span>
                      </p>
                      {resourceBookings.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-500 mb-2">Upcoming Bookings:</p>
                          <div className="space-y-1">
                            {resourceBookings.slice(0, 2).map((b) => (
                              <p key={b.id} className="text-xs text-gray-600">
                                • {new Date(b.bookingDate).toLocaleDateString()} at {b.startTime}
                              </p>
                            ))}
                            {resourceBookings.length > 2 && (
                              <p className="text-xs text-gray-500 italic">+{resourceBookings.length - 2} more...</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Stats */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600 text-sm mb-2">Total Resources</p>
            <p className="text-4xl font-bold text-indigo-600">{resources.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600 text-sm mb-2">Active Bookings</p>
            <p className="text-4xl font-bold text-green-600">{bookings.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600 text-sm mb-2">Utilization Rate</p>
            <p className="text-4xl font-bold text-purple-600">
              {resources.length > 0 ? Math.round((bookings.length / resources.length) * 100) : 0}%
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #e5e7eb;
          border-top-color: #4f46e5;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto;
        }
      `}</style>
            Deploy Now
          </a>
          <a
            className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}
