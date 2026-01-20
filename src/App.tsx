import React, { useState, useEffect } from 'react';
import { Home, Users, DollarSign, CheckSquare, Trophy, MessageSquare, BarChart3, Settings, Plus } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { RoomManager } from './components/RoomManager';
import { ExpenseTracker } from './components/ExpenseTracker';
import { ChoreManager } from './components/ChoreManager';
import { FairnessLeaderboard } from './components/FairnessLeaderboard';
import { AIMediator } from './components/AIMediator';
import { Analytics } from './components/Analytics';
import { projectId, publicAnonKey } from './utils/supabase/info';
import LanTest from './components/LanTest';


export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Room {
  id: string;
  name: string;
  createdBy: string;
  members: Array<{ id: string; name: string; joinedAt: string }>;
  createdAt: string;
}

type View =
  | 'dashboard'
  | 'rooms'
  | 'expenses'
  | 'chores'
  | 'leaderboard'
  | 'mediator'
  | 'analytics'
  | 'lan';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [showLogin, setShowLogin] = useState(true);

  // Simple login (for MVP - in production, use Supabase Auth)
  const handleLogin = (name: string, email: string) => {
    const userId = `user_${Date.now()}`;
    const user = { id: userId, name, email };
    setCurrentUser(user);
    setShowLogin(false);
    localStorage.setItem('roommateUser', JSON.stringify(user));
  };

  // Check for existing user on load
  useEffect(() => {
    const savedUser = localStorage.getItem('roommateUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setShowLogin(false);
    }
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentRoom(null);
    setShowLogin(true);
    localStorage.removeItem('roommateUser');
  };

  const handleRoomSelect = (room: Room) => {
    setCurrentRoom(room);
    setCurrentView('dashboard');
  };

  if (showLogin) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!currentUser) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-2 rounded-lg">
                <Users className="size-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Roommate War Solver AI</h1>
                {currentRoom && (
                  <p className="text-sm text-gray-500">{currentRoom.name}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{currentUser.name}</p>
                <p className="text-xs text-gray-500">{currentUser.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-6">
          {/* Sidebar Navigation */}
          <nav className="w-64 bg-white rounded-xl shadow-sm p-4 h-fit sticky top-8">
            <div className="space-y-1">
              <NavItem
                icon={Home}
                label="Dashboard"
                active={currentView === 'dashboard'}
                onClick={() => setCurrentView('dashboard')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={Users}
                label="Rooms"
                active={currentView === 'rooms'}
                onClick={() => setCurrentView('rooms')}
              />
              <NavItem
                icon={DollarSign}
                label="Expenses"
                active={currentView === 'expenses'}
                onClick={() => setCurrentView('expenses')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={CheckSquare}
                label="Chores"
                active={currentView === 'chores'}
                onClick={() => setCurrentView('chores')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={Trophy}
                label="Fairness Score"
                active={currentView === 'leaderboard'}
                onClick={() => setCurrentView('leaderboard')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={MessageSquare}
                label="AI Mediator"
                active={currentView === 'mediator'}
                onClick={() => setCurrentView('mediator')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={MessageSquare}
                label="LAN Test"
                active={currentView === 'lan'}
                onClick={() => setCurrentView('lan')}
                disabled={!currentRoom}
              />
              <NavItem
                icon={BarChart3}
                label="Analytics"
                active={currentView === 'analytics'}
                onClick={() => setCurrentView('analytics')}
                disabled={!currentRoom}
              />
            </div>

            {currentRoom && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">Room Members</h3>
                <div className="space-y-2">
                  {currentRoom.members.map(member => (
                    <div key={member.id} className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-gray-700">{member.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </nav>

          {/* Main Content */}
          <main className="flex-1">
            {currentView === 'dashboard' && currentRoom && (
              <Dashboard user={currentUser} room={currentRoom} />
            )}
            {currentView === 'rooms' && (
              <RoomManager user={currentUser} onRoomSelect={handleRoomSelect} />
            )}
            {currentView === 'expenses' && currentRoom && (
              <ExpenseTracker user={currentUser} room={currentRoom} />
            )}
            {currentView === 'chores' && currentRoom && (
              <ChoreManager user={currentUser} room={currentRoom} />
            )}
            {currentView === 'leaderboard' && currentRoom && (
              <FairnessLeaderboard room={currentRoom} currentUserId={currentUser.id} />
            )}
            {currentView === 'lan' && currentRoom && (
               <LanTest />
            )}

            {currentView === 'mediator' && currentRoom && (
              <AIMediator user={currentUser} room={currentRoom} />
            )}
            {currentView === 'analytics' && currentRoom && (
              <Analytics room={currentRoom} />
            )}
            {!currentRoom && currentView !== 'rooms' && (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <Users className="size-16 text-gray-300 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">No Room Selected</h2>
                <p className="text-gray-600 mb-6">Create or join a room to get started</p>
                <button
                  onClick={() => setCurrentView('rooms')}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition"
                >
                  Go to Rooms
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
}

function NavItem({ icon: Icon, label, active, onClick, disabled }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition
        ${active 
          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
          : disabled
          ? 'text-gray-400 cursor-not-allowed'
          : 'text-gray-700 hover:bg-gray-100'
        }
      `}
    >
      <Icon className="size-5" />
      <span>{label}</span>
    </button>
  );
}

function LoginScreen({ onLogin }: { onLogin: (name: string, email: string) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && email) {
      onLogin(name, email);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-2xl w-fit mx-auto mb-4">
            <Users className="size-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Roommate War Solver AI</h1>
          <p className="text-gray-600">End co-living conflicts with AI-powered mediation</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Enter your name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="your@email.com"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition shadow-lg"
          >
            Get Started
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            This is an MVP demo. In production, use Supabase Auth for secure authentication.
          </p>
        </div>
      </div>
    </div>
  );
}
