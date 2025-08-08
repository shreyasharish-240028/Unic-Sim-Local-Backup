'use client';

import { useState } from 'react';
import axios from 'axios';
import { SignupForm } from '../components/signup-form'; 
import { useRouter } from 'next/navigation';

export default function Signup() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    console.log("Signup request to:", `${serverUrl}/signup`);
    try {
      const res = await axios.post(`${serverUrl}/signup`, form, {withCredentials: true,});
      setMessage(`✅ ${res.data.message}`);
      router.push('/login'); // Redirect to login after successful signup
    } catch (error: unknown) {
      console.error('Signup error:', error);
      setMessage('Signup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto mt-50">
      <SignupForm
        form={form}
        onChange={handleChange}
        onSubmit={handleSubmit}
        message={message}
        isLoading={isLoading}
      />
    </div>
  );
}
