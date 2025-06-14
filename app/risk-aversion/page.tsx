'use client';

import { useState } from 'react';
import axios from 'axios';
import MusicInterlude from '../components/music-interlude';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5000/api';

export default function SelectableTable() {
  const [selectedCells, setSelectedCells] = useState<(string | null)[]>(Array(10).fill(null));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<null | {
    switching_point: number | null;
    selected_row_for_payment: number;
    selected_choice: string;
    simulated_payment: number;
  }>(null);
  const [error, setError] = useState('');
  const [showInterlude, setShowInterlude] = useState(false);
  const router = useRouter();

  const options = [
    ['10% of $2.00, 90% of $1.60', '10% of $3.85, 90% of $0.10'],
    ['20% of $2.00, 80% of $1.60', '20% of $3.85, 80% of $0.10'],
    ['30% of $2.00, 70% of $1.60', '30% of $3.85, 70% of $0.10'],
    ['40% of $2.00, 60% of $1.60', '40% of $3.85, 60% of $0.10'],
    ['50% of $2.00, 50% of $1.60', '50% of $3.85, 50% of $0.10'],
    ['60% of $2.00, 40% of $1.60', '60% of $3.85, 40% of $0.10'],
    ['70% of $2.00, 30% of $1.60', '70% of $3.85, 30% of $0.10'],
    ['80% of $2.00, 20% of $1.60', '80% of $3.85, 20% of $0.10'],
    ['90% of $2.00, 10% of $1.60', '90% of $3.85, 10% of $0.10'],
    ['100% of $2.00', '100% of $3.85'],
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
      const response = await axios.post(
        `${serverUrl}/risk-aversion`,
        { selections: selectedCells },
        { withCredentials: true },
      );

      setResult({
        switching_point: response.data.switching_point,
        selected_row_for_payment: response.data.selected_row_for_payment,
        selected_choice: response.data.selected_choice,
        simulated_payment: response.data.simulated_payment,
      });

    } catch (error) {
      console.error(error);
      alert('Error submitting data.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContinue = () => {
    setShowInterlude(true);
  };

  const allSelected = selectedCells.every((val) => val !== null);

  if (showInterlude) {
    return (
      <MusicInterlude
        audioSrc="/music/interlude.mp3"
        onContinue={() => router.push('/crt')}
      />
    );
  }

  return (
    <div className="p-4">
      <div className="flex justify-center mt-10">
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
                      
                      ${
                        result &&
                        rowIndex === (result.selected_row_for_payment - 1) &&
                        label === result.selected_choice
                          ? 'bg-yellow-300 dark:bg-yellow-600'
                          : ''
                      }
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

      {!result && (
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
      )}

      {result && (
        <div className="mt-6 text-center text-sm text-gray-800 dark:text-gray-200">
          <p><strong>Randomly selected row for payment:</strong> {result.selected_row_for_payment}</p>
          <p><strong>Selected option:</strong> {result.selected_choice}</p>
          <p><strong>Simulated payment:</strong> ${result.simulated_payment.toFixed(2)}</p>

          <div className="mt-4 flex justify-center">
            <Button onClick={handleContinue} className="text-sm px-4 py-2">
              Continue
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
