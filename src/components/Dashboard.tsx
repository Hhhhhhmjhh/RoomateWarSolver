import React, { useState, useEffect } from 'react';
import { DollarSign, CheckSquare, AlertCircle, TrendingUp, Users } from 'lucide-react';
import type { User, Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface DashboardProps {
  user: User;
  room: Room;
}

export function Dashboard({ user, room }: DashboardProps) {
  const [stats, setStats] = useState({
    totalExpenses: 0,
    yourOwed: 0,
    pendingChores: 0,
    fairnessScore: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [room.id]);

  const fetchDashboardData = async () => {
    try {
      // Fetch expenses
      const expensesRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/expenses/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const { expenses } = await expensesRes.json();

      // Calculate total expenses and what user owes
      let totalExpenses = 0;
      let yourOwed = 0;
      
      expenses?.forEach((expense: any) => {
        totalExpenses += expense.amount;
        if (expense.splitAmong.includes(user.id) && expense.paidBy !== user.id && !expense.settled) {
          yourOwed += expense.amount / expense.splitAmong.length;
        }
      });

      // Fetch chores
      const choresRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/chores/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const { chores } = await choresRes.json();

      const pendingChores = chores?.filter((c: any) => c.assignedTo === user.id && !c.completed).length || 0;

      // Fetch leaderboard for fairness score
      const leaderboardRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/leaderboard/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const { leaderboard } = await leaderboardRes.json();

      const userScore = leaderboard?.find((entry: any) => entry.userId === user.id);

      setStats({
        totalExpenses,
        yourOwed,
        pendingChores,
        fairnessScore: userScore?.score || 0,
      });
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl shadow-lg p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user.name}!</h1>
        <p className="text-purple-100">Here's what's happening in {room.name}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={DollarSign}
          title="Total Expenses"
          value={`$${stats.totalExpenses.toFixed(2)}`}
          color="blue"
        />
        <StatCard
          icon={AlertCircle}
          title="You Owe"
          value={`$${stats.yourOwed.toFixed(2)}`}
          color="orange"
        />
        <StatCard
          icon={CheckSquare}
          title="Pending Chores"
          value={stats.pendingChores.toString()}
          color="green"
        />
        <StatCard
          icon={TrendingUp}
          title="Your Fairness Score"
          value={stats.fairnessScore.toString()}
          color="purple"
          subtitle={getScoreRank(stats.fairnessScore)}
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickActionButton
            icon={DollarSign}
            label="Add Expense"
            description="Log a shared expense"
          />
          <QuickActionButton
            icon={CheckSquare}
            label="Complete Chore"
            description="Mark your chore as done"
          />
          <QuickActionButton
            icon={Users}
            label="Resolve Conflict"
            description="Get AI mediation help"
          />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-3">
          <ActivityItem
            type="expense"
            message="New expense added: Groceries ($45.00)"
            time="2 hours ago"
          />
          <ActivityItem
            type="chore"
            message="Sarah completed: Take out trash"
            time="5 hours ago"
          />
          <ActivityItem
            type="conflict"
            message="AI mediation completed for noise complaint"
            time="1 day ago"
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  icon: Icon, 
  title, 
  value, 
  color, 
  subtitle 
}: { 
  icon: React.ElementType; 
  title: string; 
  value: string; 
  color: string;
  subtitle?: string;
}) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    orange: 'from-orange-500 to-orange-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className={`bg-gradient-to-br ${colorClasses[color as keyof typeof colorClasses]} p-3 rounded-lg w-fit mb-4`}>
        <Icon className="size-6 text-white" />
      </div>
      <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}

function QuickActionButton({ 
  icon: Icon, 
  label, 
  description 
}: { 
  icon: React.ElementType; 
  label: string; 
  description: string;
}) {
  return (
    <button className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-600 hover:bg-purple-50 transition text-left group">
      <Icon className="size-6 text-gray-600 group-hover:text-purple-600 mb-2" />
      <h3 className="font-semibold text-gray-900 mb-1">{label}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </button>
  );
}

function ActivityItem({ type, message, time }: { type: string; message: string; time: string }) {
  const icons = {
    expense: DollarSign,
    chore: CheckSquare,
    conflict: AlertCircle,
  };
  const Icon = icons[type as keyof typeof icons];

  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
      <div className="bg-white p-2 rounded-lg shadow-sm">
        <Icon className="size-4 text-gray-600" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-900">{message}</p>
        <p className="text-xs text-gray-500 mt-1">{time}</p>
      </div>
    </div>
  );
}

function getScoreRank(score: number): string {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Needs Improvement';
}
