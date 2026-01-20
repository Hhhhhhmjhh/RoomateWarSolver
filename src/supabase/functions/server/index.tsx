import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';
import { calculateFairnessScore, calculateRoomLeaderboard, type FairnessMetrics } from './fairness.tsx';
import { buildConflictMediationRequest, buildHouseRulesRequest } from './gemini-prompts.tsx';

const app = new Hono();

// Middleware
app.use('*', cors());
app.use('*', logger(console.log));

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// ============= ROOM MANAGEMENT =============

// Create a new room
app.post('/make-server-078e187a/rooms', async (c) => {
  try {
    const { name, createdBy, createdByName } = await c.req.json();
    
    if (!name || !createdBy) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const roomId = crypto.randomUUID();
    const room = {
      id: roomId,
      name,
      createdBy,
      members: [{ id: createdBy, name: createdByName, joinedAt: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
    };

    await kv.set(`room:${roomId}`, room);
    await kv.set(`user:${createdBy}:rooms`, [roomId]);

    return c.json({ success: true, room });
  } catch (error) {
    console.log('Error creating room:', error);
    return c.json({ error: 'Failed to create room' }, 500);
  }
});

// Join an existing room
app.post('/make-server-078e187a/rooms/:roomId/join', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const { userId, userName } = await c.req.json();

    const room = await kv.get(`room:${roomId}`);
    if (!room) {
      return c.json({ error: 'Room not found' }, 404);
    }

    // Add member if not already in room
    if (!room.members.find((m: any) => m.id === userId)) {
      room.members.push({
        id: userId,
        name: userName,
        joinedAt: new Date().toISOString(),
      });
      await kv.set(`room:${roomId}`, room);

      // Update user's room list
      const userRooms = (await kv.get(`user:${userId}:rooms`)) || [];
      if (!userRooms.includes(roomId)) {
        userRooms.push(roomId);
        await kv.set(`user:${userId}:rooms`, userRooms);
      }
    }

    return c.json({ success: true, room });
  } catch (error) {
    console.log('Error joining room:', error);
    return c.json({ error: 'Failed to join room' }, 500);
  }
});

// Get user's rooms
app.get('/make-server-078e187a/rooms', async (c) => {
  try {
    const userId = c.req.query('userId');
    
    if (!userId) {
      return c.json({ error: 'Missing userId' }, 400);
    }

    const roomIds = (await kv.get(`user:${userId}:rooms`)) || [];
    const rooms = [];

    for (const roomId of roomIds) {
      const room = await kv.get(`room:${roomId}`);
      if (room) {
        rooms.push(room);
      }
    }

    return c.json({ rooms });
  } catch (error) {
    console.log('Error fetching rooms:', error);
    return c.json({ error: 'Failed to fetch rooms' }, 500);
  }
});

// ============= EXPENSE MANAGEMENT =============

// Add an expense
app.post('/make-server-078e187a/expenses', async (c) => {
  try {
    const { roomId, paidBy, paidByName, amount, description, splitAmong } = await c.req.json();

    const expenseId = crypto.randomUUID();
    const expense = {
      id: expenseId,
      roomId,
      paidBy,
      paidByName,
      amount: parseFloat(amount),
      description,
      splitAmong, // Array of user IDs
      date: new Date().toISOString(),
      settled: false,
    };

    await kv.set(`expense:${expenseId}`, expense);

    // Add to room's expense list
    const roomExpenses = (await kv.get(`room:${roomId}:expenses`)) || [];
    roomExpenses.push(expenseId);
    await kv.set(`room:${roomId}:expenses`, roomExpenses);

    return c.json({ success: true, expense });
  } catch (error) {
    console.log('Error adding expense:', error);
    return c.json({ error: 'Failed to add expense' }, 500);
  }
});

// Get room expenses
app.get('/make-server-078e187a/expenses/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const expenseIds = (await kv.get(`room:${roomId}:expenses`)) || [];
    const expenses = [];

    for (const expenseId of expenseIds) {
      const expense = await kv.get(`expense:${expenseId}`);
      if (expense) {
        expenses.push(expense);
      }
    }

    return c.json({ expenses });
  } catch (error) {
    console.log('Error fetching expenses:', error);
    return c.json({ error: 'Failed to fetch expenses' }, 500);
  }
});

// Settle an expense
app.patch('/make-server-078e187a/expenses/:expenseId/settle', async (c) => {
  try {
    const expenseId = c.req.param('expenseId');
    const expense = await kv.get(`expense:${expenseId}`);

    if (!expense) {
      return c.json({ error: 'Expense not found' }, 404);
    }

    expense.settled = true;
    expense.settledAt = new Date().toISOString();
    await kv.set(`expense:${expenseId}`, expense);

    return c.json({ success: true, expense });
  } catch (error) {
    console.log('Error settling expense:', error);
    return c.json({ error: 'Failed to settle expense' }, 500);
  }
});

// ============= CHORE MANAGEMENT =============

// Add a chore
app.post('/make-server-078e187a/chores', async (c) => {
  try {
    const { roomId, assignedTo, assignedToName, name, dueDate } = await c.req.json();

    const choreId = crypto.randomUUID();
    const chore = {
      id: choreId,
      roomId,
      assignedTo,
      assignedToName,
      name,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    await kv.set(`chore:${choreId}`, chore);

    // Add to room's chore list
    const roomChores = (await kv.get(`room:${roomId}:chores`)) || [];
    roomChores.push(choreId);
    await kv.set(`room:${roomId}:chores`, roomChores);

    return c.json({ success: true, chore });
  } catch (error) {
    console.log('Error adding chore:', error);
    return c.json({ error: 'Failed to add chore' }, 500);
  }
});

// Get room chores
app.get('/make-server-078e187a/chores/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const choreIds = (await kv.get(`room:${roomId}:chores`)) || [];
    const chores = [];

    for (const choreId of choreIds) {
      const chore = await kv.get(`chore:${choreId}`);
      if (chore) {
        chores.push(chore);
      }
    }

    return c.json({ chores });
  } catch (error) {
    console.log('Error fetching chores:', error);
    return c.json({ error: 'Failed to fetch chores' }, 500);
  }
});

// Complete a chore
app.patch('/make-server-078e187a/chores/:choreId/complete', async (c) => {
  try {
    const choreId = c.req.param('choreId');
    const chore = await kv.get(`chore:${choreId}`);

    if (!chore) {
      return c.json({ error: 'Chore not found' }, 404);
    }

    chore.completed = true;
    chore.completedAt = new Date().toISOString();
    await kv.set(`chore:${choreId}`, chore);

    return c.json({ success: true, chore });
  } catch (error) {
    console.log('Error completing chore:', error);
    return c.json({ error: 'Failed to complete chore' }, 500);
  }
});

// ============= CONFLICT MANAGEMENT =============

// Report a conflict
app.post('/make-server-078e187a/conflicts', async (c) => {
  try {
    const { roomId, reportedBy, reportedByName, targetUserId, targetUserName, description } = await c.req.json();

    const conflictId = crypto.randomUUID();
    const conflict = {
      id: conflictId,
      roomId,
      reportedBy,
      reportedByName,
      targetUserId,
      targetUserName,
      description,
      aiSummary: null,
      compromisePlan: [],
      createdAt: new Date().toISOString(),
      resolved: false,
    };

    await kv.set(`conflict:${conflictId}`, conflict);

    // Add to room's conflict list
    const roomConflicts = (await kv.get(`room:${roomId}:conflicts`)) || [];
    roomConflicts.push(conflictId);
    await kv.set(`room:${roomId}:conflicts`, roomConflicts);

    return c.json({ success: true, conflict });
  } catch (error) {
    console.log('Error reporting conflict:', error);
    return c.json({ error: 'Failed to report conflict' }, 500);
  }
});

// Get room conflicts
app.get('/make-server-078e187a/conflicts/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const conflictIds = (await kv.get(`room:${roomId}:conflicts`)) || [];
    const conflicts = [];

    for (const conflictId of conflictIds) {
      const conflict = await kv.get(`conflict:${conflictId}`);
      if (conflict) {
        conflicts.push(conflict);
      }
    }

    return c.json({ conflicts });
  } catch (error) {
    console.log('Error fetching conflicts:', error);
    return c.json({ error: 'Failed to fetch conflicts' }, 500);
  }
});

// ============= AI MEDIATION =============

// Mediate a conflict with Gemini AI
app.post('/make-server-078e187a/mediate', async (c) => {
  try {
    const { conflictId, reporterName, targetName, issue, context } = await c.req.json();
    
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    
    if (!geminiApiKey) {
      return c.json({ 
        error: 'Gemini API key not configured',
        fallback: {
          emotionalTone: 'neutral',
          summary: 'This conflict requires mediation. Please discuss the issue calmly and find a compromise.',
          compromisePlan: [
            'Step 1: Both parties should take time to cool down and reflect',
            'Step 2: Schedule a house meeting to discuss the issue respectfully',
            'Step 3: Agree on clear expectations and consequences going forward'
          ],
          recommendedHouseRule: 'Create a shared calendar for chores and expenses to increase transparency'
        }
      }, 200);
    }

    const prompt = buildConflictMediationRequest(reporterName, targetName, issue, context);

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates[0]?.content?.parts[0]?.text;
    
    // Parse JSON response from AI
    let mediation;
    try {
      mediation = JSON.parse(aiResponse);
    } catch {
      // If AI doesn't return valid JSON, create a structured response
      mediation = {
        emotionalTone: 'neutral',
        summary: aiResponse,
        compromisePlan: [
          'Step 1: Address the immediate concern',
          'Step 2: Establish clear communication',
          'Step 3: Prevent future issues'
        ]
      };
    }

    // Update conflict with AI mediation
    if (conflictId) {
      const conflict = await kv.get(`conflict:${conflictId}`);
      if (conflict) {
        conflict.aiSummary = mediation.summary;
        conflict.compromisePlan = mediation.compromisePlan;
        conflict.emotionalTone = mediation.emotionalTone;
        await kv.set(`conflict:${conflictId}`, conflict);
      }
    }

    return c.json({ success: true, mediation });
  } catch (error) {
    console.log('Error during AI mediation:', error);
    return c.json({ error: `AI mediation failed: ${error}` }, 500);
  }
});

// Generate house rules
app.post('/make-server-078e187a/house-rules', async (c) => {
  try {
    const { roomId, roomSize, commonConflicts, choreCompletionRate, expenseDisputeRate } = await c.req.json();
    
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    
    if (!geminiApiKey) {
      return c.json({ 
        error: 'Gemini API key not configured',
        fallback: {
          houseRules: [
            { id: 1, category: 'Cleanliness', rule: 'Clean up after yourself immediately', reasoning: 'Prevents buildup and disputes' },
            { id: 2, category: 'Expenses', rule: 'Log all shared expenses within 24 hours', reasoning: 'Maintains financial transparency' },
            { id: 3, category: 'Chores', rule: 'Complete assigned chores by the due date or notify roommates', reasoning: 'Ensures accountability' }
          ],
          customMessage: 'Great communication leads to great roommates!'
        }
      }, 200);
    }

    const prompt = buildHouseRulesRequest(roomSize, commonConflicts, choreCompletionRate, expenseDisputeRate);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates[0]?.content?.parts[0]?.text;
    const houseRules = JSON.parse(aiResponse);

    // Save house rules to room
    await kv.set(`room:${roomId}:houseRules`, houseRules);

    return c.json({ success: true, houseRules });
  } catch (error) {
    console.log('Error generating house rules:', error);
    return c.json({ error: `House rules generation failed: ${error}` }, 500);
  }
});

// ============= FAIRNESS LEADERBOARD =============

// Calculate and get fairness leaderboard
app.get('/make-server-078e187a/leaderboard/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const room = await kv.get(`room:${roomId}`);
    
    if (!room) {
      return c.json({ error: 'Room not found' }, 404);
    }

    // Get all chores and expenses for the room
    const choreIds = (await kv.get(`room:${roomId}:chores`)) || [];
    const expenseIds = (await kv.get(`room:${roomId}:expenses`)) || [];
    const conflictIds = (await kv.get(`room:${roomId}:conflicts`)) || [];

    // Calculate metrics for each member
    const metricsMap: Record<string, FairnessMetrics> = {};

    // Initialize metrics for all members
    for (const member of room.members) {
      metricsMap[member.id] = {
        userId: member.id,
        roomId,
        choresCompleted: 0,
        totalChoresAssigned: 0,
        onTimeChoreCompletions: 0,
        onTimePayments: 0,
        totalPayments: 0,
        complaintsReceived: 0,
      };
    }

    // Process chores
    for (const choreId of choreIds) {
      const chore = await kv.get(`chore:${choreId}`);
      if (chore && metricsMap[chore.assignedTo]) {
        metricsMap[chore.assignedTo].totalChoresAssigned++;
        if (chore.completed) {
          metricsMap[chore.assignedTo].choresCompleted++;
          
          // Check if completed on time
          const completedDate = new Date(chore.completedAt);
          const dueDate = new Date(chore.dueDate);
          if (completedDate <= dueDate) {
            metricsMap[chore.assignedTo].onTimeChoreCompletions++;
          }
        }
      }
    }

    // Process expenses (payments)
    for (const expenseId of expenseIds) {
      const expense = await kv.get(`expense:${expenseId}`);
      if (expense) {
        // Count each split member as having a payment
        for (const memberId of expense.splitAmong) {
          if (metricsMap[memberId]) {
            metricsMap[memberId].totalPayments++;
            if (expense.settled) {
              metricsMap[memberId].onTimePayments++;
            }
          }
        }
      }
    }

    // Process conflicts (complaints)
    for (const conflictId of conflictIds) {
      const conflict = await kv.get(`conflict:${conflictId}`);
      if (conflict && conflict.targetUserId && metricsMap[conflict.targetUserId]) {
        metricsMap[conflict.targetUserId].complaintsReceived++;
      }
    }

    // Calculate fairness scores
    const allMetrics = Object.values(metricsMap);
    const leaderboard = calculateRoomLeaderboard(allMetrics);

    // Add member names to leaderboard
    const enrichedLeaderboard = leaderboard.map(entry => {
      const member = room.members.find((m: any) => m.id === entry.userId);
      return {
        ...entry,
        userName: member?.name || 'Unknown User',
      };
    });

    return c.json({ leaderboard: enrichedLeaderboard });
  } catch (error) {
    console.log('Error calculating leaderboard:', error);
    return c.json({ error: 'Failed to calculate leaderboard' }, 500);
  }
});

// ============= ANALYTICS =============

// Get room analytics
app.get('/make-server-078e187a/analytics/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    
    const choreIds = (await kv.get(`room:${roomId}:chores`)) || [];
    const expenseIds = (await kv.get(`room:${roomId}:expenses`)) || [];
    const conflictIds = (await kv.get(`room:${roomId}:conflicts`)) || [];

    // Calculate chore completion rate
    let completedChores = 0;
    const choresByMember: Record<string, number> = {};
    
    for (const choreId of choreIds) {
      const chore = await kv.get(`chore:${choreId}`);
      if (chore) {
        if (chore.completed) completedChores++;
        choresByMember[chore.assignedTo] = (choresByMember[chore.assignedTo] || 0) + 1;
      }
    }

    const choreCompletionRate = choreIds.length > 0 
      ? Math.round((completedChores / choreIds.length) * 100) 
      : 0;

    // Calculate total expenses and settlements
    let totalExpenses = 0;
    let settledExpenses = 0;
    const expensesByMonth: Record<string, number> = {};

    for (const expenseId of expenseIds) {
      const expense = await kv.get(`expense:${expenseId}`);
      if (expense) {
        totalExpenses += expense.amount;
        if (expense.settled) settledExpenses += expense.amount;

        const month = new Date(expense.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        expensesByMonth[month] = (expensesByMonth[month] || 0) + expense.amount;
      }
    }

    // Get recent conflicts
    const recentConflicts = [];
    for (const conflictId of conflictIds.slice(-5)) {
      const conflict = await kv.get(`conflict:${conflictId}`);
      if (conflict) recentConflicts.push(conflict);
    }

    return c.json({
      analytics: {
        totalChores: choreIds.length,
        completedChores,
        choreCompletionRate,
        choresByMember,
        totalExpenses,
        settledExpenses,
        expensesByMonth,
        totalConflicts: conflictIds.length,
        recentConflicts,
      }
    });
  } catch (error) {
    console.log('Error fetching analytics:', error);
    return c.json({ error: 'Failed to fetch analytics' }, 500);
  }
});

Deno.serve(app.fetch);
