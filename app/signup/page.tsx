'use client';

import { useState } from 'react';
import axios from 'axios';

export default function Signup() {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://127.0.0.1:5000/api/signup', form);
      setMessage(`✅ ${res.data.message}`);
    } catch (err: any) {
      setMessage(`❌ ${err.response?.data?.message || 'Signup failed'}`);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Sign Up</h2>
      <form onSubmit={handleSubmit} className="space-y-2">
        <input type="text" placeholder="Username" required
          className="w-full border p-2" value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
        <input type="email" placeholder="Email" required
          className="w-full border p-2" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <input type="password" placeholder="Password" required
          className="w-full border p-2" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded">
          Sign Up
        </button>
      </form>
      <p className="mt-4">{message}</p>
    </div>
  );
}
