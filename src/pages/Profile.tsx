import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { AvatarCropDialog } from '@/components/AvatarCropDialog';
import { Camera, ArrowLeft, Loader2, User, Mail, Lock, Save, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [cropSrc, setCropSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setDisplayName(data.display_name ?? '');
          setAvatarUrl(data.avatar_url);
        }
        setLoading(false);
      });
  }, [user]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCropDone = async (blob: Blob) => {
    setCropSrc(null);
    if (!user) return;
    const filePath = `${user.id}/avatar.jpg`;
    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(filePath, blob, { upsert: true, contentType: 'image/jpeg' });
    if (uploadErr) {
      toast.error('Upload failed: ' + uploadErr.message);
      return;
    }
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
    const newUrl = urlData.publicUrl + '?t=' + Date.now();
    await supabase.from('profiles').update({ avatar_url: newUrl }).eq('id', user.id);
    setAvatarUrl(newUrl);
    toast.success('Avatar updated!');
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (error) toast.error(error.message);
    else toast.success('Profile saved!');
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error(error.message);
    else {
      toast.success('Password updated!');
      setNewPassword('');
      setConfirmPassword('');
    }
    setChangingPw(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full opacity-[0.04]" style={{ background: 'radial-gradient(circle, hsl(var(--primary)), transparent)' }} />

      <div className="max-w-xl mx-auto px-4 py-8 relative z-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Back to app
          </button>

          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}>
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">Profile Settings</h1>
          </div>

          {/* Avatar Section */}
          <div className="flex flex-col items-center mb-10">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-border bg-muted flex items-center justify-center" style={{ boxShadow: 'var(--shadow-deep)' }}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-14 h-14 text-muted-foreground" />
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-1 right-1 w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-105"
                style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}
              >
                <Camera className="w-4 h-4 text-primary-foreground" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Click camera to upload & crop</p>
          </div>

          {/* Profile Info */}
          <div className="glass-card mb-6">
            <h2 className="text-sm font-bold text-foreground mb-5 flex items-center gap-2 tracking-tight">
              <User className="w-4 h-4 text-primary" /> Profile Information
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="premium-input"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">Email</label>
                <div className="flex items-center gap-3 h-12 px-4 rounded-xl border border-input bg-muted/30 text-sm text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  {user?.email}
                </div>
              </div>
              <button onClick={handleSaveProfile} disabled={saving} className="premium-btn">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Changes</>}
              </button>
            </div>
          </div>

          {/* Change Password */}
          <div className="glass-card">
            <h2 className="text-sm font-bold text-foreground mb-5 flex items-center gap-2 tracking-tight">
              <Lock className="w-4 h-4 text-primary" /> Change Password
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  minLength={6}
                  className="premium-input"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1.5 block uppercase tracking-wider">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="premium-input"
                />
              </div>
              <button
                onClick={handleChangePassword}
                disabled={changingPw || !newPassword}
                className="premium-btn"
              >
                {changingPw ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {cropSrc && (
        <AvatarCropDialog
          open={!!cropSrc}
          imageSrc={cropSrc}
          onClose={() => setCropSrc(null)}
          onCropDone={handleCropDone}
        />
      )}
    </div>
  );
}
