import type { HistoryItem } from "./experiment-types";

export function getDisplaySignalName(signalTypeKey: string): string {
  if (signalTypeKey.startsWith("price")) return "Feature 1";
  if (signalTypeKey.startsWith("quality")) return "Feature 2";
  if (signalTypeKey.startsWith("demand")) return "Demand";
  return signalTypeKey;
}

export function formatHistoryForDisplay(history: HistoryItem[]): string[] {
  return history.map((item) => {
    const tokensSpentStr =
      typeof item.tokens_spent === "number" && !isNaN(item.tokens_spent)
        ? item.tokens_spent.toFixed(2)
        : "N/A";

    switch (item.action_type) {
      case "signal_purchase": {
        const valueStr =
          typeof item.signal_value === "number" && !isNaN(item.signal_value)
            ? item.signal_value.toFixed(2)
            : "N/A";
        return `Round ${item.round}: Bought ${getDisplaySignalName(
          item.signal_type || ""
        )} signal → Value: ${valueStr} (-${tokensSpentStr} tokens)`;
      }

      case "product_launch": {
        return `Round ${item.round}: Product Launched
          Feature 1: ${item.price}, Feature 2: ${item.quality} → Revenue: ${
          typeof item.revenue === "number" && !isNaN(item.revenue)
            ? item.revenue.toFixed(2)
            : "N/A"
        } (-${tokensSpentStr} tokens)`;
      }

      case "equity_plan": {
        const tokensEarned =
          typeof item.equity_tokens_received === "number" && !isNaN(item.equity_tokens_received)
            ? item.equity_tokens_received.toFixed(0)
            : "N/A";
        const tokensDeducted =
          typeof item.equity_tokens_deducted === "number" && !isNaN(item.equity_tokens_deducted)
            ? item.equity_tokens_deducted.toFixed(0)
            : "0";
        return `Round ${item.round}: Equity plan - received ${tokensEarned} tokens, will deduct ${tokensDeducted} tokens at the end`;
      }

      case "sub_purchase": {
        const planDetails = item.signal_type?.split("_") || [];
        const subRounds = planDetails[0] || "Unknown";
        const subTokens = planDetails[1] || "0";
        const planName = `${subTokens} signals/round x ${subRounds} rounds`;
        const subCost = item.tokens_spent;
        return `Round ${item.round}: Purchased subscription plan ${planName} (-${subCost} tokens)`;
      }

      case "round_advancement": {
        return `Round ${item.round - 1}: Advanced to next round (-${tokensSpentStr} tokens)`;
      }

      default:
        return `Round ${item.round}: ${item.action_type}`;
    }
  });
}
