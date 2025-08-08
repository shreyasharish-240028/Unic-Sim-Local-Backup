'use client';

import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { LoginForm } from '../components/login-form';
import { clearAllLocalStorage } from '../../lib/localStorage';

export default function Login() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsLoading(true);
    console.log("Signup request to:", `${serverUrl}/login`);

    try {
      
      const response = await axios.post(
        `${serverUrl}/login`,
        form,
        {
          withCredentials: true,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        }
      );
      const msg = response.data.message || 'Login successful';
      setMessage(msg);
      
      // Clear all localStorage data before redirecting
      clearAllLocalStorage();
      
      router.push('/survey');
    } catch (error: unknown) {
      console.error('Login error:', error);
      setMessage('Login failed. Please check your credentials and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto mt-50">
      <LoginForm
        form={form}
        onChange={handleChange}
        onSubmit={handleLogin}
        message={message}
        isLoading={isLoading}
      />
    </div>
  );
}
