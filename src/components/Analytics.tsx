import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, DollarSign, CheckSquare, AlertCircle, PieChart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RePieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import type { Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface AnalyticsProps {
  room: Room;
}

interface AnalyticsData {
  totalChores: number;
  completedChores: number;
  choreCompletionRate: number;
  choresByMember: Record<string, number>;
  totalExpenses: number;
  settledExpenses: number;
  expensesByMonth: Record<string, number>;
  totalConflicts: number;
  recentConflicts: any[];
}

const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export function Analytics({ room }: AnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [room.id]);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/analytics/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setAnalytics(data.analytics);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading analytics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">No analytics data available</p>
      </div>
    );
  }

  // Prepare data for charts
  const choresByMemberData = Object.entries(analytics.choresByMember || {}).map(([userId, count]) => {
    const member = room.members.find(m => m.id === userId);
    return {
      name: member?.name || 'Unknown',
      chores: count,
    };
  });

  const expensesByMonthData = Object.entries(analytics.expensesByMonth || {}).map(([month, amount]) => ({
    month,
    amount,
  }));

  const completionData = [
    { name: 'Completed', value: analytics.completedChores },
    { name: 'Pending', value: analytics.totalChores - analytics.completedChores },
  ];

  const settlementData = [
    { name: 'Settled', value: analytics.settledExpenses },
    { name: 'Pending', value: analytics.totalExpenses - analytics.settledExpenses },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1">Insights and trends for {room.name}</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={CheckSquare}
          title="Chore Completion Rate"
          value={`${analytics.choreCompletionRate}%`}
          trend={analytics.choreCompletionRate >= 70 ? 'up' : 'down'}
          trendColor={analytics.choreCompletionRate >= 70 ? 'green' : 'red'}
        />
        <StatCard
          icon={DollarSign}
          title="Total Expenses"
          value={`$${analytics.totalExpenses.toFixed(2)}`}
          subtitle={`${analytics.settledExpenses.toFixed(2)} settled`}
        />
        <StatCard
          icon={AlertCircle}
          title="Total Conflicts"
          value={analytics.totalConflicts.toString()}
          trend={analytics.totalConflicts === 0 ? 'up' : 'down'}
          trendColor={analytics.totalConflicts === 0 ? 'green' : 'orange'}
        />
        <StatCard
          icon={TrendingUp}
          title="Active Members"
          value={room.members.length.toString()}
          subtitle="roommates"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chore Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="size-5" />
            Chores by Member
          </h2>
          {choresByMemberData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={choresByMemberData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="chores" fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No chore data yet
            </div>
          )}
        </div>

        {/* Expenses by Month */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <DollarSign className="size-5" />
            Monthly Expenses
          </h2>
          {expensesByMonthData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={expensesByMonthData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="amount" stroke="#ec4899" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No expense data yet
            </div>
          )}
        </div>

        {/* Chore Completion Breakdown */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <PieChart className="size-5" />
            Chore Completion Status
          </h2>
          {analytics.totalChores > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RePieChart>
                <Pie
                  data={completionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {completionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#f59e0b'} />
                  ))}
                </Pie>
                <Tooltip />
              </RePieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No chore data yet
            </div>
          )}
        </div>

        {/* Expense Settlement Status */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <DollarSign className="size-5" />
            Expense Settlement Status
          </h2>
          {analytics.totalExpenses > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RePieChart>
                <Pie
                  data={settlementData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: $${value.toFixed(2)}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {settlementData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#f59e0b'} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => `$${value.toFixed(2)}`} />
              </RePieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No expense data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Conflicts</h2>
        {analytics.recentConflicts.length > 0 ? (
          <div className="space-y-3">
            {analytics.recentConflicts.map((conflict, index) => (
              <div key={index} className="p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
                <div className="flex items-start gap-3">
                  <AlertCircle className="size-5 text-orange-600 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 mb-1">
                      {conflict.reportedByName} vs {conflict.targetUserName}
                    </p>
                    <p className="text-sm text-gray-700">{conflict.description}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(conflict.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertCircle className="size-12 text-green-300 mx-auto mb-3" />
            <p className="text-gray-600">No recent conflicts. Great communication!</p>
          </div>
        )}
      </div>

      {/* Insights */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl shadow-lg p-6 text-white">
        <h2 className="text-2xl font-bold mb-4">Key Insights</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InsightCard
            title="Chore Performance"
            insight={
              analytics.choreCompletionRate >= 80 
                ? "Excellent! Your room maintains great chore completion." 
                : analytics.choreCompletionRate >= 60
                ? "Good progress, but there's room for improvement."
                : "Chore completion needs attention. Consider setting reminders."
            }
          />
          <InsightCard
            title="Financial Health"
            insight={
              analytics.settledExpenses === analytics.totalExpenses 
                ? "Perfect! All expenses are settled." 
                : analytics.settledExpenses >= analytics.totalExpenses * 0.7
                ? "Most expenses are settled. Keep up the good work!"
                : "Several expenses need settlement. Review pending payments."
            }
          />
          <InsightCard
            title="Conflict Level"
            insight={
              analytics.totalConflicts === 0 
                ? "Amazing! No conflicts reported. Great harmony!" 
                : analytics.totalConflicts <= 2
                ? "Low conflict level. Minor issues are being addressed."
                : "Consider a house meeting to address recurring conflicts."
            }
          />
          <InsightCard
            title="Recommendation"
            insight="Use the AI Mediator for any disputes and maintain regular house meetings to prevent conflicts."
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
  subtitle,
  trend,
  trendColor
}: { 
  icon: React.ElementType; 
  title: string; 
  value: string; 
  subtitle?: string;
  trend?: 'up' | 'down';
  trendColor?: string;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="bg-purple-100 p-2 rounded-lg">
          <Icon className="size-5 text-purple-600" />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-sm font-medium ${
            trendColor === 'green' ? 'text-green-600' : trendColor === 'red' ? 'text-red-600' : 'text-orange-600'
          }`}>
            <TrendingUp className={`size-4 ${trend === 'down' ? 'rotate-180' : ''}`} />
          </div>
        )}
      </div>
      <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}

function InsightCard({ title, insight }: { title: string; insight: string }) {
  return (
    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-purple-100 text-sm">{insight}</p>
    </div>
  );
}
