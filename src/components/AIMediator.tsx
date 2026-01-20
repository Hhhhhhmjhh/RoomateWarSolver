import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Bot, User as UserIcon, AlertCircle, CheckCircle, Lightbulb } from 'lucide-react';
import type { User, Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface AIMediatorProps {
  user: User;
  room: Room;
}

interface Conflict {
  id: string;
  roomId: string;
  reportedBy: string;
  reportedByName: string;
  targetUserId: string;
  targetUserName: string;
  description: string;
  aiSummary: string | null;
  compromisePlan: string[];
  emotionalTone?: string;
  createdAt: string;
  resolved: boolean;
}

export function AIMediator({ user, room }: AIMediatorProps) {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedConflict, setSelectedConflict] = useState<Conflict | null>(null);

  useEffect(() => {
    fetchConflicts();
  }, [room.id]);

  const fetchConflicts = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/conflicts/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setConflicts(data.conflicts || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching conflicts:', error);
      setLoading(false);
    }
  };

  const handleReportConflict = async (targetUserId: string, description: string) => {
    try {
      const targetMember = room.members.find(m => m.id === targetUserId);
      
      // Create conflict
      const conflictResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/conflicts`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            roomId: room.id,
            reportedBy: user.id,
            reportedByName: user.name,
            targetUserId,
            targetUserName: targetMember?.name || 'Unknown',
            description,
          }),
        }
      );

      const conflictData = await conflictResponse.json();
      
      if (conflictData.success) {
        // Get AI mediation
        const mediationResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/mediate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${publicAnonKey}`,
            },
            body: JSON.stringify({
              conflictId: conflictData.conflict.id,
              reporterName: user.name,
              targetName: targetMember?.name || 'Unknown',
              issue: description,
              context: `Room: ${room.name}, Members: ${room.members.length}`,
            }),
          }
        );

        const mediationData = await mediationResponse.json();
        
        // Update the conflict with AI mediation
        const updatedConflict = {
          ...conflictData.conflict,
          aiSummary: mediationData.mediation?.summary || mediationData.fallback?.summary,
          compromisePlan: mediationData.mediation?.compromisePlan || mediationData.fallback?.compromisePlan,
          emotionalTone: mediationData.mediation?.emotionalTone || mediationData.fallback?.emotionalTone,
        };

        setConflicts([updatedConflict, ...conflicts]);
        setSelectedConflict(updatedConflict);
        setShowReportModal(false);
      }
    } catch (error) {
      console.error('Error reporting conflict:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading AI mediator...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Conflict Mediator</h1>
          <p className="text-gray-600 mt-1">Get neutral, AI-powered mediation for disputes</p>
        </div>
        <button
          onClick={() => setShowReportModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition flex items-center gap-2"
        >
          <AlertCircle className="size-5" />
          Report Conflict
        </button>
      </div>

      {/* AI Mediator Info */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-start gap-4">
          <div className="bg-white/20 backdrop-blur-sm p-3 rounded-lg">
            <Bot className="size-8" />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold mb-2">How AI Mediation Works</h2>
            <p className="text-purple-100 mb-4">
              Our AI analyzes conflicts objectively, detects emotional tone, and provides neutral summaries with actionable compromise plans.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                <p className="font-semibold mb-1">1. Report Issue</p>
                <p className="text-purple-100">Describe the conflict clearly</p>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                <p className="font-semibold mb-1">2. AI Analysis</p>
                <p className="text-purple-100">Gemini AI analyzes tone & context</p>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                <p className="font-semibold mb-1">3. Get Solutions</p>
                <p className="text-purple-100">Receive 3-step compromise plan</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Conflict List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Conflicts List */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Conflicts</h2>
          {conflicts.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="size-12 text-green-300 mx-auto mb-3" />
              <p className="text-gray-600">No conflicts reported. Great teamwork!</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {conflicts.map((conflict) => (
                <button
                  key={conflict.id}
                  onClick={() => setSelectedConflict(conflict)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition ${
                    selectedConflict?.id === conflict.id 
                      ? 'border-purple-600 bg-purple-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className={`size-5 ${getEmotionColor(conflict.emotionalTone)}`} />
                      <span className="font-semibold text-gray-900">
                        {conflict.reportedByName} vs {conflict.targetUserName}
                      </span>
                    </div>
                    {conflict.emotionalTone && (
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEmotionBadgeColor(conflict.emotionalTone)}`}>
                        {conflict.emotionalTone}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">{conflict.description}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(conflict.createdAt).toLocaleDateString()} at {new Date(conflict.createdAt).toLocaleTimeString()}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mediation Details */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">AI Mediation</h2>
          {selectedConflict ? (
            <div className="space-y-4">
              {/* Issue Description */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <UserIcon className="size-4" />
                  Reported Issue
                </h3>
                <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                  {selectedConflict.description}
                </p>
              </div>

              {/* Emotional Tone */}
              {selectedConflict.emotionalTone && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <AlertCircle className="size-4" />
                    Emotional Tone
                  </h3>
                  <span className={`inline-block px-3 py-2 rounded-lg text-sm font-medium ${getEmotionBadgeColor(selectedConflict.emotionalTone)}`}>
                    {selectedConflict.emotionalTone.charAt(0).toUpperCase() + selectedConflict.emotionalTone.slice(1)}
                  </span>
                </div>
              )}

              {/* AI Summary */}
              {selectedConflict.aiSummary && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Bot className="size-4" />
                    AI Summary
                  </h3>
                  <p className="text-sm text-gray-700 bg-purple-50 p-3 rounded-lg border-2 border-purple-200">
                    {selectedConflict.aiSummary}
                  </p>
                </div>
              )}

              {/* Compromise Plan */}
              {selectedConflict.compromisePlan && selectedConflict.compromisePlan.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Lightbulb className="size-4" />
                    3-Step Compromise Plan
                  </h3>
                  <div className="space-y-2">
                    {selectedConflict.compromisePlan.map((step, index) => (
                      <div key={index} className="flex gap-3 p-3 bg-green-50 rounded-lg border-2 border-green-200">
                        <div className="bg-green-600 text-white rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 text-sm font-bold">
                          {index + 1}
                        </div>
                        <p className="text-sm text-gray-700">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!selectedConflict.aiSummary && (
                <div className="text-center py-8">
                  <Bot className="size-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600">AI mediation in progress...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <MessageSquare className="size-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600">Select a conflict to view AI mediation</p>
            </div>
          )}
        </div>
      </div>

      {showReportModal && (
        <ReportConflictModal
          roomMembers={room.members.filter(m => m.id !== user.id)}
          onClose={() => setShowReportModal(false)}
          onReport={handleReportConflict}
        />
      )}
    </div>
  );
}

function getEmotionColor(tone?: string): string {
  if (!tone) return 'text-gray-500';
  if (tone === 'calm' || tone === 'neutral') return 'text-blue-500';
  if (tone === 'frustrated') return 'text-orange-500';
  if (tone === 'angry') return 'text-red-500';
  if (tone === 'passive-aggressive') return 'text-purple-500';
  return 'text-gray-500';
}

function getEmotionBadgeColor(tone: string): string {
  if (tone === 'calm' || tone === 'neutral') return 'bg-blue-100 text-blue-700';
  if (tone === 'frustrated') return 'bg-orange-100 text-orange-700';
  if (tone === 'angry') return 'bg-red-100 text-red-700';
  if (tone === 'passive-aggressive') return 'bg-purple-100 text-purple-700';
  return 'bg-gray-100 text-gray-700';
}

function ReportConflictModal({ 
  roomMembers,
  onClose, 
  onReport 
}: { 
  roomMembers: Array<{ id: string; name: string }>;
  onClose: () => void;
  onReport: (targetUserId: string, description: string) => void;
}) {
  const [targetUserId, setTargetUserId] = useState(roomMembers[0]?.id || '');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetUserId && description.trim()) {
      onReport(targetUserId, description.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Report Conflict</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Conflict With</label>
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            >
              {roomMembers.map(member => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Describe the Issue</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              placeholder="Be specific and factual. The AI will analyze this and provide neutral mediation."
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Tip: Focus on specific behaviors and situations, not personal attacks.
            </p>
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
              Get AI Mediation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
