"use client";
import React, { useState, useEffect } from "react";
import { getBookings, clearBookings } from '@/app/agentConfigs/consultationBooking';

export default function BookingsManagement() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');

  useEffect(() => {
    const loadBookings = () => {
      const allBookings = getBookings();
      setBookings(allBookings);
    };

    loadBookings();
    const interval = setInterval(loadBookings, 2000);
    return () => clearInterval(interval);
  }, []);

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const handleClearBookings = () => {
    if (confirm('Ești sigur că vrei să ștergi toate programările?')) {
      clearBookings();
      setBookings([]);
    }
  };

  const exportBookings = () => {
    const dataStr = JSON.stringify(filteredBookings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bookings-${new Date().toISOString()}.json`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Gestionare Programări</h2>
        <div className="flex gap-2">
          <button
            onClick={exportBookings}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
          >
            Export JSON
          </button>
          <button
            onClick={handleClearBookings}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
          >
            Șterge Toate
          </button>
        </div>
      </div>

      {/* Filtre */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Toate ({bookings.length})
          </button>
          <button
            onClick={() => setFilter('confirmed')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'confirmed' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Confirmate ({bookings.filter(b => b.status === 'confirmed').length})
          </button>
          <button
            onClick={() => setFilter('cancelled')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'cancelled' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Anulate ({bookings.filter(b => b.status === 'cancelled').length})
          </button>
        </div>
      </div>

      {/* Lista de programări */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b">
          <div className="text-sm text-gray-800">
            {filteredBookings.length} programări găsite
          </div>
        </div>
        <div className="divide-y max-h-96 overflow-y-auto">
          {filteredBookings.length === 0 ? (
            <div className="p-8 text-center text-gray-700">
              Nu există programări. Programările create prin agentul de consultanță vor apărea aici.
            </div>
          ) : (
            filteredBookings.map((booking) => (
              <div key={booking.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="font-medium">{booking.clientName}</div>
                    <div className="text-sm text-gray-800">{booking.email}</div>
                    <div className="text-sm text-gray-800">{booking.phone}</div>
                  </div>
                  <div className="text-right">
                    <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                      booking.status === 'confirmed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {booking.status === 'confirmed' ? 'Confirmată' : 'Anulată'}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                  <div>
                    <div className="text-gray-800">Data</div>
                    <div className="font-medium">{booking.date}</div>
                  </div>
                  <div>
                    <div className="text-gray-800">Ora</div>
                    <div className="font-medium">{booking.time}</div>
                  </div>
                  <div>
                    <div className="text-gray-800">Tip Consultanță</div>
                    <div className="font-medium">{booking.consultationType}</div>
                  </div>
                  <div>
                    <div className="text-gray-800">Creată la</div>
                    <div className="font-medium">
                      {new Date(booking.createdAt).toLocaleString('ro-RO')}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

