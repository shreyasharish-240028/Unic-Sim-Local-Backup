'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import MusicInterlude from '../components/MusicInterlude';
import { useRouter } from 'next/navigation';


const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5000/api';



export default function SelectableTable() {
  const [selectedCells, setSelectedCells] = useState<(string | null)[]>(Array(10).fill(null));
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      
      const response = await axios.post(`${serverUrl}/risk-aversion`, 
        {selections: selectedCells },
        { withCredentials: true },
      );
      console.log('Submitted successfully: ' + JSON.stringify(response.data));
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
        onContinue={() => router.push('/crt')}
      />
    );
  }

  return (
    <div>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr>
            <th style={{ border: '1px solid black', padding: '8px' }}>Row</th>
            <th style={{ border: '1px solid black', padding: '8px' }}>Option A (Safer)</th>
            <th style={{ border: '1px solid black', padding: '8px' }}>Option B (Riskier)</th>
          </tr>
        </thead>
        <tbody>
          {options.map(([optionA, optionB], rowIndex) => (
            <tr key={rowIndex}>
              <td style={{ border: '1px solid black', padding: '10px', textAlign: 'center' }}>
                {rowIndex + 1}
              </td>
              {[
                { label: 'A', text: optionA },
                { label: 'B', text: optionB },
              ].map(({ label, text }) => (
                <td
                  key={label}
                  onClick={() => handleCellClick(rowIndex, label as 'A' | 'B')}
                  style={{
                    border: '1px solid black',
                    padding: '10px',
                    textAlign: 'center',
                    backgroundColor:
                      selectedCells[rowIndex] === label ? '#90cdf4' : '#f0f0f0',
                    cursor: 'pointer',
                  }}
                >
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {error && <p className="text-red-600 mt-2">{error}</p>}

      <button
        onClick={handleSubmit}
        disabled={!allSelected || isSubmitting}
        style={{
          marginTop: '20px',
          padding: '10px 20px',
          fontSize: '16px',
          backgroundColor: allSelected ? '#48bb78' : '#a0aec0',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: allSelected ? 'pointer' : 'not-allowed',
        }}
      >
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </div>
  );
}
