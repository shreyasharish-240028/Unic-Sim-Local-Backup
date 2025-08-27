export const questionBank = {
    "vid1-q1": {
    question: "What is your goal in this experiment?",
    options: [
      { value: "a", label: "To learn what other participants are doing" },
      { value: "b", label: "To get as many advisory signals as possible" },
      { value: "c", label: "To make strategic decisions that maximise your startup's final performance" },
      { value: "d", label: "To finish the task quickly" },
    ],
    correctAnswer: "c",
  },
  //vid2-q1
    "vid2-q1": {
    question: "What is true about the two markets (Market A and Market B)?",
    options: [
      { value: "a", label: "They have identical preferences for price and quality" },
      { value: "b", label: "You know their preferneces at the start" },
      { value: "c", label: "You must learn their preferences over time" },
      { value: "d", label: "Both markets are always profitable" },
    ],
    correctAnswer: "c",
  },
  //vid3-q1
    "vid3-q1": {
    question: "What happens if your product's price and quality are far from the market's preferred values?",
    options: [
      { value: "a", label: "You automatically gain full demand" },
      { value: "b", label: "You lose market share due to mismatch" },
      { value: "c", label: "You pay less to launch" },
      { value: "d", label: "Your profit increases" },
    ],
    correctAnswer: "b",
  },
  //vid4-q1
    "vid4-q1": {
    question: "What is true about advisory signals?",
    options: [
      { value: "a", label: "They provide noisy hints about market preferences" },
      { value: "b", label: "They always give the exact answer" },
      { value: "c", label: "The more signals you buy, the higher your cost savings" },
      { value: "d", label: "They are free and unlimited" },
    ],
    correctAnswer: "a",
  },
  //vid5-q1
    "vid5-q1": {
    question: "What is common across all pricing plans?",
    options: [
      { value: "a", label: "You begin with a limited token budget" },
      { value: "b", label: "All plans give you unlimited advice" },
      { value: "c", label: "Loans are mandatory" },
      { value: "d", label: "Subscription plans are cheaper in all cases" },
    ],
    correctAnswer: "a",
  },
  //vid6-q1
    "vid6-q1": {
    question: "What are the three actions you can take in each round?",
    options: [
      { value: "a", label: "Watch videos, skip questions, wait" },
      { value: "b", label: "Borrow tokens, pay loans, review signals" },
      { value: "c", label: "Buy signals, adjust price/quality, decide whether to launch" },
      { value: "d", label: "Check others’ performance, guess, relaunch" },
    ],
    correctAnswer: "c",
  },
  //vid7-q1
    "vid7-q1": {
    question: "Which of the following affects your final score?",
    options: [
      { value: "a", label: "The number of videos you watched" },
      { value: "b", label: "Your revenue, launch costs, signal costs, and loan repayment" },
      { value: "c", label: "How fast you answered questions" },
      { value: "d", label: "The number of signals purchased regardless of quality" },
    ],
    correctAnswer: "b",
  },
  //vid8-q1
    "vid8-q1": {
    question: "Which of these is the larget living animal?",
    options: [
      { value: "a", label: "Humpback Whale" },
      { value: "b", label: "Whale Shark" },
      { value: "c", label: "African Elephant" },
      { value: "d", label: "Blue Whale" },
    ],
    correctAnswer: "d",
    }
};
export type QuestionId = keyof typeof questionBank;