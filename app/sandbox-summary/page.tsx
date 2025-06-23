"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5001/api";

interface SummaryData {
  user_id: number;
  total_signals: number;
  signals_by_type: Record<string, number>;
  total_launches: number;
  total_revenue: number;
  total_cost: number;
  total_profit: number;
  final_revenue_after_equity: number;
  tokens_spent: number;
  tokens_earned_from_equity: number;
  remaining_tokens: number;
  equity_percentage: number;
  equity_deduction: number;
  subscription_tokens?: number;
}

export default function SandboxSummaryPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQuestion, setShowQuestion] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const question = "Which of the following tradeoffs did you experience in the sandbox?";
  const options = [
    "(a) Using signals improves my belief but costs tokens.",
    "(b) Launching earlier carries more risk.",
    "(c) Too many signals leave fewer tokens for launching.",
    "(d) All of the above."
  ];

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await axios.get(`${serverUrl}/sandbox/summary`, {
          withCredentials: true,
        });
        setSummary(response.data.summary);
      } catch (err: any) {
        console.error("Error fetching sandbox summary:", err);
        setError(err.response?.data?.error || "Failed to fetch summary");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  const handleProceed = () => {
    setShowQuestion(true);
  };

  const handleAnswerChange = (answer: string) => {
    setSelectedAnswer(answer);
  };

  const handleSubmit = async () => {
    if (!selectedAnswer.trim()) {
      alert("Please select an answer before proceeding.");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const response = await axios.post(
        `${serverUrl}/sandbox/comprehension-question`,
        { answer: selectedAnswer },
        { withCredentials: true }
      );

      if (response.status === 200) {
        // Mark sandbox as completed
        await axios.post(
          `${serverUrl}/sandbox/mark-completion`,
          {},
          { withCredentials: true }
        );
        
        router.push('/');
      } else {
        alert("Failed to submit answer. Please try again.");
      }
    } catch (error: any) {
      console.error('Error submitting comprehension question:', error);
      const errorMessage = error?.response?.data?.error || "Failed to submit answer. Please try again.";
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white flex items-center justify-center">
        <div className="text-xl">Loading summary...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white flex items-center justify-center">
        <div className="text-xl text-red-600 dark:text-red-400">Error: {error}</div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white flex items-center justify-center">
        <div className="text-xl">No summary data available</div>
      </div>
    );
  }

  if (showQuestion) {
    return (
      <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white flex flex-col items-center pt-12 px-4">
        <div className="w-full max-w-xl space-y-6 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 bg-gray-100 dark:bg-gray-900 shadow-xl">
          <div>
            <h2 className="text-xl font-semibold mb-2">Experiment Comprehension Question</h2>
            <p className="text-base leading-relaxed">
              {question}
            </p>
          </div>

          <div className="space-y-2">
            {options.map((option, idx) => (
              <label key={idx} className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="question"
                  value={option}
                  checked={selectedAnswer === option}
                  onChange={() => handleAnswerChange(option)}
                  disabled={isSubmitting}
                  className="form-radio h-4 w-4 accent-black dark:accent-white"
                />
                <span className="text-sm">{option}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-6 py-2 bg-black dark:bg-black dark:border-2 dark:border-white text-white dark:text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isOddUserId = summary.user_id % 2 === 1;

  return (
    <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-center">Sandbox Summary</h1>

          {/* Performance Overview */}
          <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-4">Performance Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Total Revenue</div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${summary.total_revenue.toFixed(2)}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Total Cost</div>
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  ${summary.total_cost.toFixed(2)}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Net Profit</div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  ${summary.total_profit.toFixed(2)}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Final Revenue</div>
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  ${summary.final_revenue_after_equity.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Actions Taken */}
          <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-4">Actions Taken</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium mb-3">Signals Purchased</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Total Signals:</span>
                    <span className="font-semibold">{summary.total_signals}</span>
                  </div>
                  {Object.entries(summary.signals_by_type).map(([type, count]) => (
                    <div key={type} className="flex justify-between text-sm">
                      <span className="capitalize">{type}:</span>
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium mb-3">Product Launches</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Total Launches:</span>
                    <span className="font-semibold">{summary.total_launches}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Token Management */}
          <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-4">Token Management</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium mb-3">Token Usage</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Tokens Spent:</span>
                    <span className="font-semibold text-red-600 dark:text-red-400">{summary.tokens_spent}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Remaining Tokens:</span>
                    <span className="font-semibold text-green-600 dark:text-green-400">{summary.remaining_tokens}</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium mb-3">Token Earnings</h3>
                <div className="space-y-2">
                  {isOddUserId ? (
                    <div className="flex justify-between">
                      <span>Earned from Equity:</span>
                      <span className="font-semibold text-blue-600 dark:text-blue-400">{summary.tokens_earned_from_equity}</span>
                    </div>
                  ) : (
                    <div className="flex justify-between">
                      <span>Subscription Tokens:</span>
                      <span className="font-semibold text-purple-600 dark:text-purple-400">{summary.subscription_tokens || 0}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Equity Plan (for odd user IDs) */}
          {isOddUserId && summary.equity_percentage > 0 && (
            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
              <h2 className="text-2xl font-semibold mb-4">Equity Plan Details</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Equity Percentage:</span>
                  <span className="font-semibold">{summary.equity_percentage}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Equity Deduction:</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    ${summary.equity_deduction.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tokens Earned:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">{summary.tokens_earned_from_equity}</span>
                </div>
              </div>
            </div>
          )}

          {/* Proceed Button */}
          <div className="text-center">
            <button
              onClick={handleProceed}
              className="px-6 py-3 bg-black dark:bg-black dark:border-2 dark:border-white text-white dark:text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800 transition-colors"
            >
              Proceed
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 