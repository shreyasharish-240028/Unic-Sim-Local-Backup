"use client";

// Signal Table
 
interface Signal {
  signal_type: string;
  market: string;
  signal_value: number;
}

function getDisplaySignalName(signalType: string) {
  const s = signalType.toLowerCase();
  if (s.includes("price") || s.includes("feature 1")) return "Feature 1";
  if (s.includes("quality") || s.includes("feature 2")) return "Feature 2";
  if (s.includes("demand")) return "Demand";
  return signalType;
}

interface RightPanelSignalsPurchasedProps {
  signals: Signal[];
}

export default function RightPanelSignalsPurchased({ signals }: RightPanelSignalsPurchasedProps) {
  const groupedSignals: { [market: string]: { [type: string]: Signal[] } } = {};

  signals.forEach((signal) => {
    if (!groupedSignals[signal.market]) {
      groupedSignals[signal.market] = {};
    }
    const baseType = signal.signal_type.toLowerCase().replace(/\s+signal/i, "");
    if (!groupedSignals[signal.market][baseType]) {
      groupedSignals[signal.market][baseType] = [];
    }
    groupedSignals[signal.market][baseType].push(signal);
  });

  return (
    <div className="mb-6 mt-6">
      <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">Signals Purchased</h3>

      {signals.length > 0 ? (
        <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-800">
                <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold">
                  Signal
                </th>
                <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold">
                  Values
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(groupedSignals)
                .sort()
                .map((market) =>
                  Object.keys(groupedSignals[market])
                    .sort()
                    .map((type) => {
                      const signalsOfType = groupedSignals[market][type];
                      const values = signalsOfType
                        .map((s) => s.signal_value?.toFixed(2) || "N/A")
                        .join(", ");
                      return (
                        <tr
                          key={`${market}-${type}`}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize">
                            {getDisplaySignalName(type)}
                          </td>
                          <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1">
                            {values}
                          </td>
                        </tr>
                      );
                    })
                )}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic bg-white dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          No signals purchased this round.
        </p>
      )}
    </div>
  );
}
