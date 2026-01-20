import React, { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Award, Medal, Star } from 'lucide-react';
import type { Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface FairnessLeaderboardProps {
  room: Room;
  currentUserId: string;
}

interface LeaderboardEntry {
  userId: string;
  userName: string;
  score: number;
  rank: string;
  breakdown: {
    choreScore: number;
    paymentScore: number;
    complaintScore: number;
  };
}

export function FairnessLeaderboard({ room, currentUserId }: FairnessLeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [room.id]);

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/leaderboard/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoading(false);
    }
  };

  const currentUserEntry = leaderboard.find(entry => entry.userId === currentUserId);
  const currentUserRank = leaderboard.findIndex(entry => entry.userId === currentUserId) + 1;

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Calculating fairness scores...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Fairness Leaderboard</h1>
        <p className="text-gray-600 mt-1">Track roommate accountability and contributions</p>
      </div>

      {/* Current User Score Highlight */}
      {currentUserEntry && (
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 mb-1">Your Fairness Score</p>
              <p className="text-5xl font-bold">{currentUserEntry.score}</p>
              <p className="text-purple-100 mt-2">Rank: #{currentUserRank} of {leaderboard.length}</p>
            </div>
            <div className="text-right">
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 mb-2">
                <Trophy className="size-12" />
              </div>
              <p className="text-xl font-bold">{currentUserEntry.rank}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4">
            <ScoreBreakdownItem
              label="Chore Score"
              value={currentUserEntry.breakdown.choreScore}
              weight="40%"
            />
            <ScoreBreakdownItem
              label="Payment Score"
              value={currentUserEntry.breakdown.paymentScore}
              weight="35%"
            />
            <ScoreBreakdownItem
              label="Complaint Score"
              value={currentUserEntry.breakdown.complaintScore}
              weight="25%"
            />
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Rankings</h2>
        {leaderboard.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="size-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No data yet. Complete chores and pay expenses to build your score!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((entry, index) => (
              <LeaderboardCard
                key={entry.userId}
                entry={entry}
                rank={index + 1}
                isCurrentUser={entry.userId === currentUserId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Score Explanation */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">How Scores Are Calculated</h2>
        <div className="space-y-4">
          <ExplanationItem
            icon={TrendingUp}
            title="Chore Completion (40% weight)"
            description="Based on completing assigned chores on time. Higher completion rate = higher score."
            color="blue"
          />
          <ExplanationItem
            icon={Award}
            title="Payment Punctuality (35% weight)"
            description="Based on settling shared expenses promptly. Consistent payments boost your score."
            color="green"
          />
          <ExplanationItem
            icon={Star}
            title="Complaint Ratio (25% weight)"
            description="Penalties for complaints received. Fewer conflicts = better score."
            color="orange"
          />
        </div>

        <div className="mt-6 p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
          <h3 className="font-semibold text-purple-900 mb-2">Score Ranks</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="text-center">
              <p className="font-bold text-green-600">85-100</p>
              <p className="text-gray-700">Excellent</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-blue-600">70-84</p>
              <p className="text-gray-700">Good</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-orange-600">50-69</p>
              <p className="text-gray-700">Fair</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-red-600">0-49</p>
              <p className="text-gray-700">Needs Improvement</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreBreakdownItem({ 
  label, 
  value, 
  weight 
}: { 
  label: string; 
  value: number; 
  weight: string;
}) {
  return (
    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 text-center">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-purple-100 mt-1">{label}</p>
      <p className="text-xs text-purple-200 mt-1">{weight}</p>
    </div>
  );
}

function LeaderboardCard({ 
  entry, 
  rank, 
  isCurrentUser 
}: { 
  entry: LeaderboardEntry;
  rank: number;
  isCurrentUser: boolean;
}) {
  const getRankIcon = () => {
    if (rank === 1) return <Trophy className="size-8 text-yellow-500" />;
    if (rank === 2) return <Medal className="size-8 text-gray-400" />;
    if (rank === 3) return <Medal className="size-8 text-orange-600" />;
    return (
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-600">
        {rank}
      </div>
    );
  };

  const getRankColor = () => {
    if (entry.score >= 85) return 'from-green-500 to-green-600';
    if (entry.score >= 70) return 'from-blue-500 to-blue-600';
    if (entry.score >= 50) return 'from-orange-500 to-orange-600';
    return 'from-red-500 to-red-600';
  };

  return (
    <div className={`p-4 rounded-lg border-2 ${isCurrentUser ? 'border-purple-600 bg-purple-50' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          {getRankIcon()}
          
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{entry.userName}</h3>
              {isCurrentUser && (
                <span className="px-2 py-1 bg-purple-600 text-white text-xs font-medium rounded-full">
                  You
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
              <span>Chore: {entry.breakdown.choreScore}</span>
              <span>Payment: {entry.breakdown.paymentScore}</span>
              <span>Complaints: {entry.breakdown.complaintScore}</span>
            </div>
          </div>
        </div>

        <div className="text-right ml-4">
          <div className={`bg-gradient-to-r ${getRankColor()} text-white px-4 py-2 rounded-lg mb-2`}>
            <p className="text-3xl font-bold">{entry.score}</p>
          </div>
          <p className="text-sm font-medium text-gray-600">{entry.rank}</p>
        </div>
      </div>

      {rank === 1 && (
        <div className="mt-3 pt-3 border-t border-yellow-200 bg-yellow-50 -mx-4 -mb-4 px-4 py-3 rounded-b-lg">
          <p className="text-sm font-medium text-yellow-800 flex items-center gap-2">
            <Star className="size-4 fill-yellow-500 text-yellow-500" />
            Top Performer! Keep up the great work!
          </p>
        </div>
      )}
    </div>
  );
}

function ExplanationItem({ 
  icon: Icon, 
  title, 
  description, 
  color 
}: { 
  icon: React.ElementType; 
  title: string; 
  description: string;
  color: string;
}) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    orange: 'from-orange-500 to-orange-600',
  };

  return (
    <div className="flex gap-4">
      <div className={`bg-gradient-to-br ${colorClasses[color as keyof typeof colorClasses]} p-3 rounded-lg h-fit`}>
        <Icon className="size-5 text-white" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}
