import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setTokens } = useAuth();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error) {
      console.error('Authentication error:', error);
      navigate('/?error=' + error);
      return;
    }

    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');

    if (accessToken && refreshToken) {
      // Store tokens and update auth context
      setTokens(accessToken, refreshToken);
      // Redirect to dashboard
      navigate('/dashboard', { replace: true });
    } else {
      // Fallback if tokens are missing
      navigate('/', { replace: true });
    }
  }, [searchParams, navigate, setTokens]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0a0f1e] text-white">
      <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
      <h2 className="text-xl font-medium text-slate-300">Authenticating...</h2>
      <p className="text-slate-500 text-sm mt-2">Please wait while we verify your credentials.</p>
    </div>
  );
}
