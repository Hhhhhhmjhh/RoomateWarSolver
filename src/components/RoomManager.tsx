import React, { useState, useEffect } from 'react';
import { Plus, Users, Calendar, ArrowRight } from 'lucide-react';
import type { User, Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface RoomManagerProps {
  user: User;
  onRoomSelect: (room: Room) => void;
}

export function RoomManager({ user, onRoomSelect }: RoomManagerProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();
  }, [user.id]);

  const fetchRooms = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/rooms?userId=${user.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setRooms(data.rooms || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching rooms:', error);
      setLoading(false);
    }
  };

  const handleCreateRoom = async (roomName: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/rooms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            name: roomName,
            createdBy: user.id,
            createdByName: user.name,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setRooms([...rooms, data.room]);
        setShowCreateModal(false);
      }
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/rooms/${roomId}/join`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            userId: user.id,
            userName: user.name,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        fetchRooms();
        setShowJoinModal(false);
      }
    } catch (error) {
      console.error('Error joining room:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading rooms...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Rooms</h1>
          <p className="text-gray-600 mt-1">Manage your living spaces</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowJoinModal(true)}
            className="px-4 py-2 border-2 border-purple-600 text-purple-600 rounded-lg font-medium hover:bg-purple-50 transition"
          >
            Join Room
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition flex items-center gap-2"
          >
            <Plus className="size-5" />
            Create Room
          </button>
        </div>
      </div>

      {rooms.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Users className="size-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No rooms yet</h2>
          <p className="text-gray-600 mb-6">Create or join a room to start managing expenses and chores</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition"
          >
            Create Your First Room
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} onSelect={() => onRoomSelect(room)} />
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}

      {showJoinModal && (
        <JoinRoomModal
          onClose={() => setShowJoinModal(false)}
          onJoin={handleJoinRoom}
        />
      )}
    </div>
  );
}

function RoomCard({ room, onSelect }: { room: Room; onSelect: () => void }) {
  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition p-6 border-2 border-transparent hover:border-purple-600 cursor-pointer group">
      <div className="flex items-start justify-between mb-4">
        <div className="bg-gradient-to-br from-purple-100 to-pink-100 p-3 rounded-lg group-hover:from-purple-600 group-hover:to-pink-600 transition">
          <Users className="size-6 text-purple-600 group-hover:text-white transition" />
        </div>
        <button
          onClick={onSelect}
          className="text-gray-400 group-hover:text-purple-600 transition"
        >
          <ArrowRight className="size-5" />
        </button>
      </div>

      <h3 className="text-xl font-bold text-gray-900 mb-2">{room.name}</h3>
      
      <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
        <Users className="size-4" />
        <span>{room.members.length} members</span>
      </div>

      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Calendar className="size-4" />
        <span>Created {new Date(room.createdAt).toLocaleDateString()}</span>
      </div>

      <button
        onClick={onSelect}
        className="mt-6 w-full py-2 bg-gray-100 group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-pink-600 text-gray-700 group-hover:text-white rounded-lg font-medium transition"
      >
        Open Room
      </button>
    </div>
  );
}

function CreateRoomModal({ 
  onClose, 
  onCreate 
}: { 
  onClose: () => void; 
  onCreate: (name: string) => void;
}) {
  const [roomName, setRoomName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomName.trim()) {
      onCreate(roomName.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Create New Room</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Room Name</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., Apartment 4B"
              required
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition"
            >
              Create Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function JoinRoomModal({ 
  onClose, 
  onJoin 
}: { 
  onClose: () => void; 
  onJoin: (roomId: string) => void;
}) {
  const [roomId, setRoomId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomId.trim()) {
      onJoin(roomId.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Join Room</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Room ID</label>
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Enter room ID from your roommate"
              required
            />
            <p className="text-xs text-gray-500 mt-2">Ask your roommate for the room ID to join</p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition"
            >
              Join Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
