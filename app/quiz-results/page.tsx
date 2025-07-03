'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

interface QuizResultsResponse {
  risk_aversion: { simulated_payment: number } | null;
  oct: { correct_ranges: number; total_questions: number } | null;
  crt: { total_correct: number; answers: string[]; user_answers: string[] } | null;
}

export default function QuizResults() {
  const [results, setResults] = useState<QuizResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchResults() {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_SERVER_URL}/quiz-results`, { withCredentials: true });
        setResults(res.data);
      } catch {
        setError('Failed to fetch quiz results.');
      } finally {
        setLoading(false);
      }
    }
    fetchResults();
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-xl text-black dark:text-white">Loading results...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-xl text-red-600 dark:text-red-400">{error}</div>;

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col items-center pt-12 px-4">
      <div className="w-full max-w-2xl space-y-10">
        <h1 className="text-3xl font-bold mb-6 text-center">Quiz Results</h1>

        {/* Risk Aversion */}
        <section className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 shadow">
          <h2 className="text-2xl font-semibold mb-2">Risk Aversion</h2>
          {results?.risk_aversion ? (
            <p><strong>Simulated Payment:</strong> ${results.risk_aversion.simulated_payment.toFixed(2)}</p>
          ) : <p>No risk aversion result found.</p>}
        </section>

        {/* CRT */}
        <section className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 shadow">
          <h2 className="text-2xl font-semibold mb-2">Cognitive Reflection Test</h2>
          {results?.crt ? (
            <p><strong>Total Correct:</strong> {results.crt.total_correct} / 3</p>
          ) : <p>No CRT result found.</p>}
        </section>

        {/* OCT */}
        <section className="bg-gray-100 dark:bg-gray-900 rounded-lg p-6 shadow">
          <h2 className="text-2xl font-semibold mb-2">Overconfidence Calibration Task</h2>
          {results?.oct ? (
            <p><strong>Correct Ranges:</strong> {results.oct.correct_ranges} / {results.oct.total_questions}</p>
          ) : <p>No OCT result found.</p>}
        </section>
      </div>
      <button
        onClick={() => router.push('/video-quiz1')}
        className="mt-12 bg-black text-white px-8 py-3 rounded-lg font-semibold text-sm shadow hover:bg-gray-800 transition dark:bg-white dark:text-black dark:hover:bg-gray-200"
      >
        Continue
      </button>
    </div>
  );
}
