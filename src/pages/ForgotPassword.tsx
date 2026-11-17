import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Zap, Mail, ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error(error.message);
    else toast.success('Check your email for a password reset link!');
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background relative overflow-hidden">
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full opacity-[0.06]" style={{ background: 'radial-gradient(circle, hsl(var(--neon-cyan)), transparent)' }} />
      <div className="absolute bottom-1/4 right-1/3 w-[400px] h-[400px] rounded-full opacity-[0.04]" style={{ background: 'radial-gradient(circle, hsl(var(--neon-magenta)), transparent)' }} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-md mx-4 relative z-10">
        <div className="flex items-center justify-center gap-3 mb-10">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}>
            <Zap className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Data FilterFlow</h1>
        </div>

        <div className="glass-card" style={{ borderColor: 'hsl(var(--neon-cyan) / 0.1)' }}>
          <h2 className="text-xl font-bold text-foreground mb-1 tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>Reset password</h2>
          <p className="text-sm text-muted-foreground mb-8">Enter your email to receive a reset link.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required className="premium-input-icon" />
            </div>
            <button type="submit" disabled={loading} className="premium-btn w-full">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Link'}
            </button>
          </form>

          <button onClick={() => navigate('/auth')} className="mt-6 flex items-center gap-1.5 text-sm text-primary hover:underline mx-auto font-bold">
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </button>
        </div>
      </motion.div>
    </div>
  );
}
