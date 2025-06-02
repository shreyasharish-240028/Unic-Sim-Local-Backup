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
      const res = await axios.post('http://127.0.0.1:5000/api/login', form);
      const { token, user_id } = res.data;

      // Store token for authenticated requests
      localStorage.setItem('jwt', token);
      setMessage(`Logged in as user ${user_id}`);
      console.log(`User ID: ${user_id}`);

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
