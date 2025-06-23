import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5001/api';

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkLogin = async () => {
      try {
        await axios.get(`${serverUrl}/check-session`, { withCredentials: true });
        setChecking(false);
      } catch {
        router.push('/login');
      }
    };
    checkLogin();
  }, []);

  if (checking) return null; 

  return <>{children}</>;
}
