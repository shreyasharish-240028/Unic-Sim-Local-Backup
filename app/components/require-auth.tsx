'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

interface RequireAuthProps {
  children: React.ReactNode;
}

export default function RequireAuth({ children }: RequireAuthProps) {
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await axios.get(`${process.env.NEXT_PUBLIC_SERVER_URL}/check-session`, { withCredentials: true });
        setChecking(false);
      } catch {
        setChecking(false);
        router.push('/login');
      }
    };
    checkAuth();
  }, [router]);

  if (checking) return null; 

  return <>{children}</>;
}
