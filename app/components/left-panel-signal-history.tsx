"use client";


// Collapsible signal history table.
 
export interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}

interface LeftPanelSignalHistoryProps {
  show: boolean;
  loading: boolean;
  signalHistory: SignalHistoryItem[];
  onToggle: () => void;
  disabled?: boolean;
}

export default function LeftPanelSignalHistory({
  show,
  loading,
  signalHistory,
  onToggle,
  disabled = false,
}: LeftPanelSignalHistoryProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        className={`w-full border rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
          show ? "border-red-600 text-red-600" : "border-black text-black"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {show ? "Hide Signal History" : "Show Signal History"}
      </button>

      {show && (
        <div className="mt-6 space-y-4">
          <h3 className="text-lg font-semibold">Signal History</h3>
          {loading ? (
            <div className="text-center py-4 text-gray-500">Loading history...</div>
          ) : (
            <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg border">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 border-b font-semibold">Round</th>
                    <th className="px-3 py-2 border-b font-semibold">Type</th>
                    <th className="px-3 py-2 border-b font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {signalHistory.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-3 py-2 border-b">{item.round}</td>
                      <td className="px-3 py-2 border-b capitalize">{item.signal_type}</td>
                      <td className="px-3 py-2 border-b">{item.signal_value?.toFixed(2) || "N/A"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
