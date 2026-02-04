"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

// Helper to map backend signal_type keys
function getDisplaySignalName(signalTypeKey: string) {
  if (signalTypeKey.startsWith('price')) return 'Feature 1';
  if (signalTypeKey.startsWith('quality')) return 'Feature 2';
  if (signalTypeKey.startsWith('demand')) return 'Demand';
  return signalTypeKey;
}

interface SummaryData {
  user_id: number;
  total_signals: number;
  signals_by_type: Record<string, Record<string, number>>;
  total_launches: number;
  total_revenue: number;
  total_cost: number;
  final_revenue: number;
  tokens_spent: number;
  tokens_earned_from_equity: number;
  tokens_deducted_from_equity: number;
  remaining_tokens: number;
  subscription_tokens: number;
  final_tokens: number;
}

export default function ExperimentSummaryPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRestarting, setIsRestarting] = useState(false); // FOR TESTING ONLY
  const router = useRouter();

  // FOR TESTING ONLY
  const handleRestart = async () => {
    setIsRestarting(true);
    try {
      console.log('Attempting to call delete-user-data API...');
      console.log('Server URL:', serverUrl);
      
      // Call the delete_user_data API
      const response = await axios.delete(`${serverUrl}/experiment/delete-user-data`, {
        withCredentials: true,
      });
      
      console.log('API call successful:', response.data);

      // Reset localStorage variables
      if (typeof window !== 'undefined') {
        localStorage.setItem('experiment-current-round', '1');
        localStorage.setItem('experiment-current-stage', 'signal-selection');
        console.log('LocalStorage reset complete');
      }

      // Redirect to experiment page
      router.push('/experiment');
    } catch (error: unknown) {
      console.error('Error restarting experiment:', error);
      
      if (axios.isAxiosError(error)) {
        console.error('Axios error details:', {
          message: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          config: {
            url: error.config?.url,
            method: error.config?.method,
            headers: error.config?.headers
          }
        });
        
        if (error.response) {
          // Server responded with error status
          alert(`Server error: ${error.response.status} - ${error.response.data?.error || error.message}`);
        } else if (error.request) {
          // Request was made but no response received
          alert('Network error: No response from server. Please check your connection.');
        } else {
          // Something else happened
          alert(`Request error: ${error.message}`);
        }
      } else {
        alert('Failed to restart experiment. Please try again.');
      }
    } finally {
      setIsRestarting(false);
    }
  };
  // END FOR TESTING ONLY

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await axios.get(`${serverUrl}/experiment/summary`, {
          withCredentials: true,
        });
        setSummary(response.data.summary);
        
        // Mark experiment as completed when summary is viewed
        await axios.post(
          `${serverUrl}/experiment/mark-completion`,
          {},
          { withCredentials: true }
        );
      } catch (error: unknown) {
        console.error("Error fetching experiment summary:", error);
        setError("Failed to fetch summary data");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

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

  // Determine plan type based on user_id % 3
  // 0 = subscription, 1 = equity, 2 = no plan
  const planType = summary.user_id % 3;

  return (
    <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-center">Experiment Summary</h1>

          {/* Performance Overview */}
          <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-4">Performance Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Total Revenue</div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${summary.total_revenue.toFixed(2)}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                <div className="text-gray-600 dark:text-gray-400 text-sm">Final Tokens</div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {summary.final_tokens.toFixed(2)}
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
                  {/* Group by market first */}
                  {(() => {
                    const marketSignals: Record<string, Record<string, number>> = {};
                    Object.entries(summary.signals_by_type).forEach(([signalType, marketCounts]) => {
                      Object.entries(marketCounts).forEach(([market, count]) => {
                        if (!marketSignals[market]) {
                          marketSignals[market] = {};
                        }
                        marketSignals[market][signalType] = count;
                      });
                    });
                    return Object.entries(marketSignals).map(([market, signalCounts]) => (
                      <div key={market} className="space-y-1">
                        <div className="font-medium text-sm text-gray-700 dark:text-gray-300">
                          {market}
                        </div>
                        {Object.entries(signalCounts).map(([signalType, count]) => (
                          <div
                            key={`${market}-${signalType}`}
                            className="flex justify-between text-sm text-gray-600 dark:text-gray-400 ml-4"
                          >
                            <span className="capitalize">{getDisplaySignalName(signalType)}:</span>
                            <span>{count}</span>
                          </div>
                        ))}
                      </div>
                    ));
                  })()}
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
                    <span className="font-semibold">{summary.tokens_spent.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Remaining Tokens:</span>
                    <span className="font-semibold">{summary.remaining_tokens.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* {(planType === 0 || planType === 1) && (
                <div>
                  <h3 className="text-lg font-medium mb-3">Token Earnings</h3>
                  <div className="space-y-2">
                    {planType === 1 ? (
                      <div className="flex justify-between">
                        <span>Earned from Equity:</span>
                        <span className="font-semibold dark:text-blue-400">{summary.tokens_earned_from_equity}</span>
                      </div>
                    ) : (
                      <div className="flex justify-between">
                        <span>Subscription Tokens:</span>
                        <span className="font-semibold text-purple-600 dark:text-purple-400">{summary.subscription_tokens.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )} */}
            </div>
          </div>


          {/* Equity Plan (for planType 1) */}
          {/* {planType === 1 && summary.tokens_deducted_from_equity > 0 && (
            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 mb-8">
              <h2 className="text-2xl font-semibold mb-4">Equity Plan Details</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Tokens Earned:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">{summary.tokens_earned_from_equity}</span>
                </div>
                <div className="flex justify-between">
                  <span>Equity Deduction:</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    {summary.tokens_deducted_from_equity}
                  </span>
                </div>
              </div>
            </div>
          )} */}

          {/* Navigation UNCOMMENT LATER!!!!*/}
          {/* <div className="text-center">
            <button
              onClick={() => router.push("/")}
              className="px-6 py-3 bg-black dark:bg-black dark:border-2 dark:border-white text-white dark:text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800 transition-colors"
            >
              Return to Home
            </button> 
            UNCOMMENT LATER!!!!*/}
          {/* FOR TESTING ONLY */}
          <div className="text-center space-y-4">
            <div className="flex justify-center space-x-4">
              <button
                onClick={handleRestart}
                disabled={isRestarting}
                className="px-6 py-3 bg-red-600 dark:bg-red-600 text-white dark:text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRestarting ? "Restarting..." : "Restart Experiment"}
              </button>
              <button
                onClick={() => router.push("/")}
                className="px-6 py-3 bg-black dark:bg-black dark:border-2 dark:border-white text-white dark:text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800 transition-colors"
              >
                Return to Home
              </button>
            </div>
            {isRestarting && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Clearing all data and resetting experiment...
              </p>
            )}
            {/* END FOR TESTING ONLY */}
          </div>
        </div>
      </div>
    </div>
  );
}
