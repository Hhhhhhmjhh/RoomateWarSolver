// Fairness Score Calculation Engine
// Calculates a 0-100 fairness score based on weighted variables

export interface FairnessMetrics {
  userId: string;
  roomId: string;
  choresCompleted: number;
  totalChoresAssigned: number;
  onTimeChoreCompletions: number;
  onTimePayments: number;
  totalPayments: number;
  complaintsReceived: number;
}

export interface FairnessScore {
  userId: string;
  roomId: string;
  score: number;
  breakdown: {
    choreScore: number;
    paymentScore: number;
    complaintScore: number;
  };
  rank: string; // "Excellent", "Good", "Fair", "Poor"
}

// Weights for fairness calculation
const WEIGHTS = {
  CHORE_COMPLETION: 0.40, // 40% weight
  PAYMENT_PUNCTUALITY: 0.35, // 35% weight
  COMPLAINT_RATIO: 0.25, // 25% weight
};

export function calculateFairnessScore(metrics: FairnessMetrics): FairnessScore {
  // Chore Score (0-100): Based on completion rate and timeliness
  let choreScore = 0;
  if (metrics.totalChoresAssigned > 0) {
    const completionRate = metrics.choresCompleted / metrics.totalChoresAssigned;
    const timelinessRate = metrics.onTimeChoreCompletions / metrics.totalChoresAssigned;
    choreScore = ((completionRate * 0.6) + (timelinessRate * 0.4)) * 100;
  }

  // Payment Score (0-100): Based on on-time payment ratio
  let paymentScore = 0;
  if (metrics.totalPayments > 0) {
    paymentScore = (metrics.onTimePayments / metrics.totalPayments) * 100;
  }

  // Complaint Score (0-100): Penalties for complaints received
  const complaintPenalty = Math.min(metrics.complaintsReceived * 10, 100);
  const complaintScore = 100 - complaintPenalty;

  // Weighted Total Score
  const totalScore = Math.round(
    (choreScore * WEIGHTS.CHORE_COMPLETION) +
    (paymentScore * WEIGHTS.PAYMENT_PUNCTUALITY) +
    (complaintScore * WEIGHTS.COMPLAINT_RATIO)
  );

  // Determine rank
  let rank = "Poor";
  if (totalScore >= 85) rank = "Excellent";
  else if (totalScore >= 70) rank = "Good";
  else if (totalScore >= 50) rank = "Fair";

  return {
    userId: metrics.userId,
    roomId: metrics.roomId,
    score: totalScore,
    breakdown: {
      choreScore: Math.round(choreScore),
      paymentScore: Math.round(paymentScore),
      complaintScore: Math.round(complaintScore),
    },
    rank,
  };
}

// Calculate fairness scores for all members in a room
export function calculateRoomLeaderboard(
  allMetrics: FairnessMetrics[]
): FairnessScore[] {
  return allMetrics
    .map(calculateFairnessScore)
    .sort((a, b) => b.score - a.score);
}
