'use client';

import { useState } from 'react';
import axios from 'axios';

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5000/api";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);  

  const handleReset = async () => {
    setMessage('');
    setSuccess(false);
    try {
      const res = await axios.post(`${serverUrl}/forgot-password`, { email });
      setMessage(`${res.data.message}`);
      setSuccess(true);
      setEmail('');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Reset failed';
      setMessage(`${msg}`);
      setSuccess(false);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Reset Password</h2>
      <input
        type="email"
        placeholder="Enter your email"
        required
        className="w-full border p-2 mb-2"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={success}  // Disable input after success
      />
      <button
        onClick={handleReset}
        className="bg-blue-500 text-white px-4 py-2 rounded"
        disabled={success}  // Disable button after success
      >
        Send Reset Link
      </button>
      <p className="mt-4 text-sm">{message}</p>

      {success && (
        <p className="mt-2 text-green-600">
          Please check your email for the password reset link.
        </p>
      )}
    </div>
  );
}
