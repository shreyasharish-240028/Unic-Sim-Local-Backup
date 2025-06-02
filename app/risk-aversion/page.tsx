'use client';

import { useState } from 'react';
import axios from 'axios';

export default function SelectableTable() {
  const [selectedCells, setSelectedCells] = useState<(string | null)[]>(Array(10).fill(null));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCellClick = (rowIndex: number, col: string) => {
    const updated = [...selectedCells];
    updated[rowIndex] = col;
    setSelectedCells(updated);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      const response = await axios.post('http://127.0.0.1:5000/api/submit-selections', {
        selections: selectedCells,
      });

      alert('Submitted successfully: ' + JSON.stringify(response.data));
    } catch (error) {
      console.error(error);
      alert('Error submitting data.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <tbody>
          {[...Array(10)].map((_, rowIndex: number) => (
            <tr key={rowIndex}>
              {['A', 'B'].map((col: string) => (
                <td
                  key={col}
                  onClick={() => handleCellClick(rowIndex, col)}
                  style={{
                    border: '1px solid black',
                    padding: '10px',
                    textAlign: 'center',
                    backgroundColor:
                      selectedCells[rowIndex] === col ? '#90cdf4' : '#f0f0f0',
                    cursor: 'pointer',
                  }}
                >
                  Row {rowIndex + 1} - {col}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <button
        onClick={handleSubmit}
        disabled={isSubmitting}
        style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px' }}
      >
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </div>
  );
}
