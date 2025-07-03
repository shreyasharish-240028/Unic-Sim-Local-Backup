'use client';

import { useState } from 'react';
import axios from 'axios';
import { ForgotPasswordForm } from '../components/forgot-password-form';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'email') {
      setEmail(value);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setSuccess(false);
    
    try {
      const res = await axios.post(`${serverUrl}/forgot-password`, { email });
      setMessage(res.data.message || 'Reset link sent successfully');
      setSuccess(true);
      setEmail('');
    } catch (error: unknown) {
      console.error('Error sending reset email:', error);
      setMessage('Failed to send reset email. Please try again.');
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto mt-50">
      <ForgotPasswordForm
        email={email}
        onChange={handleChange}
        onSubmit={handleReset}
        message={message}
        success={success}
      />
    </div>
  );
}
