import React, { useState, useEffect } from 'react';
import { DollarSign, Plus, CheckCircle, Clock, Users } from 'lucide-react';
import type { User, Room } from '../App';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface ExpenseTrackerProps {
  user: User;
  room: Room;
}

interface Expense {
  id: string;
  roomId: string;
  paidBy: string;
  paidByName: string;
  amount: number;
  description: string;
  splitAmong: string[];
  date: string;
  settled: boolean;
  settledAt?: string;
}

export function ExpenseTracker({ user, room }: ExpenseTrackerProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExpenses();
  }, [room.id]);

  const fetchExpenses = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/expenses/${room.id}`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );
      const data = await response.json();
      setExpenses(data.expenses || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching expenses:', error);
      setLoading(false);
    }
  };

  const handleAddExpense = async (description: string, amount: number, splitAmong: string[]) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/expenses`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            roomId: room.id,
            paidBy: user.id,
            paidByName: user.name,
            amount,
            description,
            splitAmong,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setExpenses([data.expense, ...expenses]);
        setShowAddModal(false);
      }
    } catch (error) {
      console.error('Error adding expense:', error);
    }
  };

  const handleSettleExpense = async (expenseId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-078e187a/expenses/${expenseId}/settle`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );

      const data = await response.json();
      if (data.success) {
        setExpenses(expenses.map(e => e.id === expenseId ? data.expense : e));
      }
    } catch (error) {
      console.error('Error settling expense:', error);
    }
  };

  // Calculate balances
  const calculateBalances = () => {
    const balances: Record<string, number> = {};
    
    room.members.forEach(member => {
      balances[member.id] = 0;
    });

    expenses.forEach(expense => {
      if (!expense.settled) {
        const splitAmount = expense.amount / expense.splitAmong.length;
        expense.splitAmong.forEach(memberId => {
          if (memberId !== expense.paidBy) {
            balances[memberId] -= splitAmount;
            balances[expense.paidBy] += splitAmount;
          }
        });
      }
    });

    return balances;
  };

  const balances = calculateBalances();
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const settledExpenses = expenses.filter(e => e.settled).reduce((sum, e) => sum + e.amount, 0);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p className="text-gray-500">Loading expenses...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Expense Tracker</h1>
          <p className="text-gray-600 mt-1">Manage shared expenses for {room.name}</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition flex items-center gap-2"
        >
          <Plus className="size-5" />
          Add Expense
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <DollarSign className="size-5 text-blue-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Total Expenses</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">${totalExpenses.toFixed(2)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Settled</h3>
          </div>
          <p className="text-3xl font-bold text-gray-900">${settledExpenses.toFixed(2)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-2 rounded-lg ${balances[user.id] >= 0 ? 'bg-green-100' : 'bg-orange-100'}`}>
              <DollarSign className={`size-5 ${balances[user.id] >= 0 ? 'text-green-600' : 'text-orange-600'}`} />
            </div>
            <h3 className="text-sm font-medium text-gray-600">Your Balance</h3>
          </div>
          <p className={`text-3xl font-bold ${balances[user.id] >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
            {balances[user.id] >= 0 ? '+' : ''}${balances[user.id].toFixed(2)}
          </p>
        </div>
      </div>

      {/* Balances Overview */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Balance Overview</h2>
        <div className="space-y-3">
          {room.members.map(member => (
            <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold">
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium text-gray-900">{member.name}</span>
              </div>
              <span className={`font-bold ${balances[member.id] >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
                {balances[member.id] >= 0 ? '+' : ''}${balances[member.id].toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Expense List */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">All Expenses</h2>
        {expenses.length === 0 ? (
          <div className="text-center py-12">
            <DollarSign className="size-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No expenses yet. Add your first shared expense!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.map((expense) => (
              <ExpenseItem
                key={expense.id}
                expense={expense}
                currentUserId={user.id}
                roomMembers={room.members}
                onSettle={handleSettleExpense}
              />
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddExpenseModal
          roomMembers={room.members}
          currentUserId={user.id}
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddExpense}
        />
      )}
    </div>
  );
}

function ExpenseItem({ 
  expense, 
  currentUserId, 
  roomMembers,
  onSettle 
}: { 
  expense: Expense;
  currentUserId: string;
  roomMembers: Array<{ id: string; name: string }>;
  onSettle: (id: string) => void;
}) {
  const splitAmount = expense.amount / expense.splitAmong.length;
  const youOwe = expense.splitAmong.includes(currentUserId) && expense.paidBy !== currentUserId;
  const youPaid = expense.paidBy === currentUserId;

  return (
    <div className={`p-4 rounded-lg border-2 ${expense.settled ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{expense.description}</h3>
          <p className="text-sm text-gray-600">
            Paid by <span className="font-medium">{expense.paidByName}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-gray-900">${expense.amount.toFixed(2)}</p>
          <p className="text-sm text-gray-600">${splitAmount.toFixed(2)} per person</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <Users className="size-4 text-gray-500" />
        <span className="text-sm text-gray-600">
          Split among {expense.splitAmong.length} {expense.splitAmong.length === 1 ? 'person' : 'people'}
        </span>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
        <div className="flex items-center gap-2">
          {expense.settled ? (
            <>
              <CheckCircle className="size-5 text-green-600" />
              <span className="text-sm font-medium text-green-600">Settled</span>
            </>
          ) : (
            <>
              <Clock className="size-5 text-orange-600" />
              <span className="text-sm font-medium text-orange-600">Pending</span>
            </>
          )}
        </div>

        {!expense.settled && youOwe && (
          <button
            onClick={() => onSettle(expense.id)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition"
          >
            Mark as Paid
          </button>
        )}

        {youPaid && !expense.settled && (
          <span className="text-sm text-purple-600 font-medium">Waiting for payment</span>
        )}
      </div>

      <p className="text-xs text-gray-500 mt-2">
        {new Date(expense.date).toLocaleDateString()} at {new Date(expense.date).toLocaleTimeString()}
      </p>
    </div>
  );
}

function AddExpenseModal({ 
  roomMembers,
  currentUserId,
  onClose, 
  onAdd 
}: { 
  roomMembers: Array<{ id: string; name: string }>;
  currentUserId: string;
  onClose: () => void;
  onAdd: (description: string, amount: number, splitAmong: string[]) => void;
}) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [splitAmong, setSplitAmong] = useState<string[]>(roomMembers.map(m => m.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim() && amount && splitAmong.length > 0) {
      onAdd(description.trim(), parseFloat(amount), splitAmong);
    }
  };

  const toggleMember = (memberId: string) => {
    if (splitAmong.includes(memberId)) {
      setSplitAmong(splitAmong.filter(id => id !== memberId));
    } else {
      setSplitAmong([...splitAmong, memberId]);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Add Expense</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., Groceries"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Amount ($)</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Split Among</label>
            <div className="space-y-2">
              {roomMembers.map(member => (
                <label key={member.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={splitAmong.includes(member.id)}
                    onChange={() => toggleMember(member.id)}
                    className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-gray-900">{member.name}</span>
                </label>
              ))}
            </div>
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
              Add Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
