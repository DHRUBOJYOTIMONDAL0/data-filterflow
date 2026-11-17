import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Zap, Lock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) setReady(true);
    else { toast.error('Invalid or expired reset link.'); navigate('/auth', { replace: true }); }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) toast.error(error.message);
    else { toast.success('Password updated! Redirecting...'); setTimeout(() => navigate('/', { replace: true }), 1500); }
    setLoading(false);
  };

  if (!ready) return null;

  return (
    <div className="flex items-center justify-center min-h-screen bg-background relative overflow-hidden">
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full opacity-[0.06]" style={{ background: 'radial-gradient(circle, hsl(var(--neon-cyan)), transparent)' }} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-md mx-4 relative z-10">
        <div className="flex items-center justify-center gap-3 mb-10">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}>
            <Zap className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Data FilterFlow</h1>
        </div>

        <div className="glass-card" style={{ borderColor: 'hsl(var(--neon-cyan) / 0.1)' }}>
          <h2 className="text-xl font-bold text-foreground mb-1 tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Set new password</h2>
          <p className="text-sm text-muted-foreground mb-8">Enter your new password below.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="password" placeholder="New password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="premium-input-icon" />
            </div>
            <button type="submit" disabled={loading} className="premium-btn w-full">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
