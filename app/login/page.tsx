'use client';

import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '' });
  const [message, setMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    try {
      const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5001/api';
      const response = await axios.post(`${serverUrl}/api/login`,
        form,
        { withCredentials: true, 
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        }
      });
      const msg = response.data.message || 'Login successful';
      setMessage(msg);

      // Redirect
      router.push('/survey'); 
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Login failed';
      setMessage(`${msg}`);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Login</h2>
      <form onSubmit={handleLogin} className="space-y-2">
        <input
          type="text"
          placeholder="Username"
          required
          className="w-full border p-2"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
        <input
          type="password"
          placeholder="Password"
          required
          className="w-full border p-2"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button type="submit" className="bg-green-500 text-white px-4 py-2 rounded">
          Login
        </button>
        <div className="text-sm text-gray-500 ">
        <button
          onClick={() => router.push('/forgot-password')}
          className="mt-4 text-blue-500 text-sm underline cursor-pointer"
        >
          Forgot password?
        </button>
        </div>
      </form>
      <p className="mt-4 text-sm">{message}</p>
    </div>
  );
}
