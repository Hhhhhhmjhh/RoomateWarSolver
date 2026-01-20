import React, { useState, useEffect } from 'react';
import { CheckSquare, Plus, Calendar, User, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import type { User as UserType, Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ChoreManagerProps {
  user: UserType;
  room: Room;
}

interface Chore {
  id: string;
  roomId: string;
  assignedTo: string;
  assignedToName: string;
  name: string;
  dueDate: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export function ChoreManager({ user, room }: ChoreManagerProps) {
  const [chores, setChores] = useState<Chore[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'mine' | 'pending' | 'completed'>('all');

  useEffect(() => {
    fetchChores();
  }, [room.id]);

  const fetchChores = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/chores/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setChores(data.chores || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching chores:', error);
      setLoading(false);
    }
  };

  const handleAddChore = async (name: string, assignedTo: string, dueDate: string) => {
    try {
      const member = room.members.find(m => m.id === assignedTo);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/chores`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            roomId: room.id,
            assignedTo,
            assignedToName: member?.name || 'Unknown',
            name,
            dueDate,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setChores([data.chore, ...chores]);
        setShowAddModal(false);
      }
    } catch (error) {
      console.error('Error adding chore:', error);
    }
  };

  const handleCompleteChore = async (choreId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/chores/${choreId}/complete`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );

      const data = await response.json();
      if (data.success) {
        setChores(chores.map(c => c.id === choreId ? data.chore : c));
      }
    } catch (error) {
      console.error('Error completing chore:', error);
    }
  };

  // Calculate stats
  const myChores = chores.filter(c => c.assignedTo === user.id);
  const pendingChores = myChores.filter(c => !c.completed);
  const completedChores = myChores.filter(c => c.completed);
  const overdueChores = pendingChores.filter(c => new Date(c.dueDate) < new Date());

  // Filter chores
  const filteredChores = chores.filter(chore => {
    if (filter === 'mine') return chore.assignedTo === user.id;
    if (filter === 'pending') return !chore.completed;
    if (filter === 'completed') return chore.completed;
    return true;
  });

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading chores...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Chore Manager</h1>
          <p className="text-gray-600 mt-1">Track and manage household chores</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition flex items-center gap-2"
        >
          <Plus className="size-5" />
          Add Chore
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <CheckSquare className="size-5 text-blue-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">My Chores</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">{myChores.length}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-orange-100 p-2 rounded-lg">
              <Clock className="size-5 text-orange-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Pending</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">{pendingChores.length}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Completed</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">{completedChores.length}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-red-100 p-2 rounded-lg">
              <AlertCircle className="size-5 text-red-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Overdue</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">{overdueChores.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex gap-2">
          <FilterButton
            label="All Chores"
            active={filter === 'all'}
            onClick={() => setFilter('all')}
          />
          <FilterButton
            label="My Chores"
            active={filter === 'mine'}
            onClick={() => setFilter('mine')}
          />
          <FilterButton
            label="Pending"
            active={filter === 'pending'}
            onClick={() => setFilter('pending')}
          />
          <FilterButton
            label="Completed"
            active={filter === 'completed'}
            onClick={() => setFilter('completed')}
          />
        </div>
      </div>

      {/* Chores List */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          {filter === 'all' ? 'All Chores' : 
           filter === 'mine' ? 'My Chores' : 
           filter === 'pending' ? 'Pending Chores' : 
           'Completed Chores'}
        </h2>
        {filteredChores.length === 0 ? (
          <div className="text-center py-12">
            <CheckSquare className="size-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No chores found. Add a new chore to get started!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredChores.map((chore) => (
              <ChoreItem
                key={chore.id}
                chore={chore}
                currentUserId={user.id}
                onComplete={handleCompleteChore}
              />
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddChoreModal
          roomMembers={room.members}
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddChore}
        />
      )}
    </div>
  );
}

function FilterButton({ 
  label, 
  active, 
  onClick 
}: { 
  label: string; 
  active: boolean; 
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-medium transition ${
        active 
          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white' 
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      {label}
    </button>
  );
}

function ChoreItem({ 
  chore, 
  currentUserId, 
  onComplete 
}: { 
  chore: Chore;
  currentUserId: string;
  onComplete: (id: string) => void;
}) {
  const isOverdue = !chore.completed && new Date(chore.dueDate) < new Date();
  const isAssignedToMe = chore.assignedTo === currentUserId;
  const dueDate = new Date(chore.dueDate);
  const today = new Date();
  const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className={`p-4 rounded-lg border-2 ${
      chore.completed ? 'border-green-200 bg-green-50' : 
      isOverdue ? 'border-red-200 bg-red-50' : 
      'border-gray-200 bg-white'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className={`font-semibold text-lg ${chore.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
              {chore.name}
            </h3>
            {isAssignedToMe && !chore.completed && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                Your Task
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
            <div className="flex items-center gap-2">
              <User className="size-4" />
              <span>{chore.assignedToName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="size-4" />
              <span>{dueDate.toLocaleDateString()}</span>
              {!chore.completed && (
                <span className={`font-medium ${isOverdue ? 'text-red-600' : daysUntilDue <= 2 ? 'text-orange-600' : 'text-gray-600'}`}>
                  {isOverdue ? `${Math.abs(daysUntilDue)} days overdue` : `${daysUntilDue} days left`}
                </span>
              )}
            </div>
          </div>

          {chore.completed && chore.completedAt && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="size-4" />
              <span>Completed on {new Date(chore.completedAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>

        {!chore.completed && isAssignedToMe && (
          <button
            onClick={() => onComplete(chore.id)}
            className="ml-4 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition flex items-center gap-2"
          >
            <CheckCircle className="size-4" />
            Complete
          </button>
        )}
      </div>
    </div>
  );
}

function AddChoreModal({ 
  roomMembers,
  onClose, 
  onAdd 
}: { 
  roomMembers: Array<{ id: string; name: string }>;
  onClose: () => void;
  onAdd: (name: string, assignedTo: string, dueDate: string) => void;
}) {
  const [name, setName] = useState('');
  const [assignedTo, setAssignedTo] = useState(roomMembers[0]?.id || '');
  const [dueDate, setDueDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && assignedTo && dueDate) {
      onAdd(name.trim(), assignedTo, dueDate);
    }
  };

  // Get tomorrow's date as default
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Add Chore</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Chore Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., Take out trash"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assign To</label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            >
              {roomMembers.map(member => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={minDate}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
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
              Add Chore
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}