'use client';

import { useState } from 'react';
import axios from 'axios';
import MusicInterlude from '../components/music-interlude';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import RequireAuth from '../components/require-auth';

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

export default function SelectableTable() {
  const [selectedCells, setSelectedCells] = useState<(string | null)[]>(Array(10).fill(null));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showInterlude, setShowInterlude] = useState(false);
  const router = useRouter();

  const options = [
    ['10% to win $2.00, 90% to win $1.60', '10% to win $3.85, 90% to win $0.10'],
    ['20% to win $2.00, 80% to win $1.60', '20% to win $3.85, 80% to win $0.10'],
    ['30% to win $2.00, 70% to win $1.60', '30% to win $3.85, 70% to win $0.10'],
    ['40% to win $2.00, 60% to win $1.60', '40% to win $3.85, 60% to win $0.10'],
    ['50% to win $2.00, 50% to win $1.60', '50% to win $3.85, 50% to win $0.10'],
    ['60% to win $2.00, 40% to win $1.60', '60% to win $3.85, 40% to win $0.10'],
    ['70% to win $2.00, 30% to win $1.60', '70% to win $3.85, 30% to win $0.10'],
    ['80% to win $2.00, 20% to win $1.60', '80% to win $3.85, 20% to win $0.10'],
    ['90% to win $2.00, 10% to win $1.60', '90% to win $3.85, 10% to win $0.10'],
    ['100% to win $2.00', '100% to win $3.85'],
  ];

  const handleCellClick = (rowIndex: number, column: 'A' | 'B') => {
    const updated = [...selectedCells];
    updated[rowIndex] = column;
    setSelectedCells(updated);
    setError('');
  };

  const handleSubmit = async () => {
    if (selectedCells.includes(null)) {
      setError('Please select an option for every row before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post(
        `${serverUrl}/risk-aversion`,
        { selections: selectedCells },
        { withCredentials: true },
      );
      setShowInterlude(true);
    } catch (error) {
      console.error(error);
      alert('Error submitting data.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const allSelected = selectedCells.every((val) => val !== null);

  if (showInterlude) {
    return (
      <MusicInterlude
        audioSrc="/music/interlude.mp3"
        onContinue={() => router.push('/crt-intro')}
      />
    );
  }

  return (
    <RequireAuth>
      <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col items-center pt-12 px-4">
        <div className="w-full max-w-xl flex flex-col items-center mb-8">
          <p className="text-base text-center text-gray-700 dark:text-gray-300">Choose in each row the option that you prefer.</p>
        </div>
        <div className="flex justify-center w-full">
          <table className="w-[1000px] border border-grey-300 text-sm rounded-md">
            <thead className="bg-muted">
              <tr>
                <th className="bg-white border border-grey-300 px-4 py-2 text-center dark:bg-black">Row</th>
                <th className="bg-gray-400 border border-gray-300 px-4 py-2 text-center dark:bg-black dark:border border-inherit">Option A</th>
                <th className="bg-gray-400 border border-gray-300 px-4 py-2 text-center dark:bg-black dark:border border-inherit">Option B</th>
              </tr>
            </thead>
            <tbody>
              {options.map(([optionA, optionB], rowIndex) => (
                <tr key={rowIndex}>
                  <td className="border px-4 py-2 text-center">{rowIndex + 1}</td>
                  {[
                    { label: 'A', text: optionA },
                    { label: 'B', text: optionB },
                  ].map(({ label, text }) => (
                    <td
                      key={label}
                      onClick={() => handleCellClick(rowIndex, label as 'A' | 'B')}
                      className={`
                        border px-4 py-2 text-center cursor-pointer transition-colors 
                        ${selectedCells[rowIndex] === label ? 'bg-blue-200 dark:bg-blue-500 text-black' : 'bg-gray-100 dark:bg-gray-800'}
                      `}
                    >
                      {text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <p className="text-red-600 mt-2 text-sm text-center">{error}</p>}

        <div className="mt-4 flex justify-center">
          <Button
            onClick={handleSubmit}
            disabled={!allSelected || isSubmitting}
            className="w-62 text-sm px-4 py-1.5"
            variant={allSelected ? 'default' : 'secondary'}
          >
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </div>
    </RequireAuth>
  );
}
