import { Upload, LayoutDashboard, Wrench, GitBranch, Download, History, BarChart3, Moon, Sun, Menu, X, LogOut, UserCircle, PieChart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import logo from '../../public/logo.png';

export type SidebarTab = 'upload' | 'overview' | 'cleaning' | 'pipeline' | 'export' | 'versions' | 'profiling' | 'visualize';

interface Props {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  hasDataset: boolean;
}

const SECTIONS = [
  { label: 'DATA', items: [
    { key: 'upload' as SidebarTab, label: 'Upload Dataset', icon: Upload, requiresData: false },
    { key: 'overview' as SidebarTab, label: 'Overview', icon: LayoutDashboard, requiresData: true },
    { key: 'profiling' as SidebarTab, label: 'Data Profiling', icon: BarChart3, requiresData: true },
    { key: 'visualize' as SidebarTab, label: 'Visualize', icon: PieChart, requiresData: true },
  ]},
  { label: 'CLEAN', items: [
    { key: 'cleaning' as SidebarTab, label: 'Cleaning Tools', icon: Wrench, requiresData: true },
    { key: 'pipeline' as SidebarTab, label: 'Pipeline', icon: GitBranch, requiresData: true },
  ]},
  { label: 'OUTPUT', items: [
    { key: 'export' as SidebarTab, label: 'Export', icon: Download, requiresData: true },
    { key: 'versions' as SidebarTab, label: 'Versions', icon: History, requiresData: true },
  ]},
];

export function AppSidebar({ activeTab, onTabChange, hasDataset }: Props) {
  const isMobile = useIsMobile();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('filterflow-theme') === 'dark' ||
        (!localStorage.getItem('filterflow-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('filterflow-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const handleTabChange = (tab: SidebarTab) => {
    onTabChange(tab);
    if (isMobile) setMobileOpen(false);
  };

  const sidebarContent = (
    <>
      {/* Brand */}
      <motion.div 
        className="p-5 flex items-center gap-3"
        initial={{ opacity: 0, y: -30, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
      >
        <motion.img
          src={logo}
          alt="Data FilterFlow"
          className="w-10 h-10 object-contain"
          initial={{ rotate: -180, scale: 0 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
          whileHover={{ scale: 1.15, rotate: 15 }}
          whileTap={{ scale: 0.85 }}
        />
        <motion.div 
          className="flex-1 min-w-0"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.35 }}
        >
          <h1 className="text-sm font-bold tracking-tight" style={{ color: '#3d8b3d' }}>
            Data FilterFlow
          </h1>
        </motion.div>
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-xl hover:bg-muted/20 transition-colors">
            <X className="w-5 h-5" style={{ color: 'hsl(var(--sidebar-fg))' }} />
          </button>
        )}
      </motion.div>

      {/* Neon divider */}
      <motion.div 
        className="mx-4 h-px" 
        style={{ background: 'linear-gradient(90deg, transparent, hsl(var(--neon-cyan) / 0.5), hsl(var(--neon-magenta) / 0.5), transparent)' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.4 }}
      />

      <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto overflow-x-visible">
        {SECTIONS.map((section, sIdx) => (
          <div key={section.label}>
            <motion.p 
              className="sidebar-section-title"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.3 + sIdx * 0.15 }}
            >
              {section.label}
            </motion.p>
            <div className="space-y-0.5">
              {section.items.map((item, iIdx) => {
                const disabled = item.requiresData && !hasDataset;
                const itemDelay = 0.4 + sIdx * 0.15 + iIdx * 0.08;
                return (
                  <motion.button
                    key={item.key}
                    onClick={() => !disabled && handleTabChange(item.key)}
                    className={`sidebar-item w-full ${activeTab === item.key ? 'active' : ''} ${disabled ? 'opacity-25 cursor-not-allowed' : ''}`}
                    initial={{ opacity: 0, y: 20, scale: 0.7 }}
                    animate={{ opacity: disabled ? 0.25 : 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 20, delay: itemDelay }}
                    whileHover={!disabled ? { scale: 1.05, x: 6 } : {}}
                    whileTap={!disabled ? { scale: 0.93 } : {}}
                  >
                    <motion.span
                      initial={{ rotate: -90 }}
                      animate={{ rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 10, delay: itemDelay + 0.1 }}
                    >
                      <item.icon className="w-4 h-4" />
                    </motion.span>
                    <span className="font-medium">{item.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Neon divider */}
      <motion.div 
        className="mx-4 h-px" 
        style={{ background: 'linear-gradient(90deg, transparent, hsl(var(--neon-cyan) / 0.5), hsl(var(--neon-magenta) / 0.5), transparent)' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.8 }}
      />

      <motion.div 
        className="px-3 py-4 space-y-1"
        initial={{ opacity: 0, y: 30, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.9 }}
      >
        {user && (
          <motion.button
            onClick={() => { navigate('/profile'); if (isMobile) setMobileOpen(false); }}
            className="sidebar-item w-full justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            <UserCircle className="w-4 h-4" />
            <span className="text-xs font-medium">Profile</span>
          </motion.button>
        )}
        <motion.button
          onClick={() => setDark(d => !d)}
          className="sidebar-item w-full justify-center gap-2"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span className="text-xs font-medium">{dark ? 'Light' : 'Dark'}</span>
        </motion.button>
        <motion.button
          onClick={signOut}
          className="sidebar-item w-full justify-center gap-2 hover:!text-destructive"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
        >
          <LogOut className="w-4 h-4" />
          <span className="text-xs font-medium">Sign Out</span>
        </motion.button>
      </motion.div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <div className="fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-xl">
          <button onClick={() => setMobileOpen(true)} className="p-1.5 rounded-xl hover:bg-muted transition-colors">
            <Menu className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <img src={logo} alt="Data FilterFlow" className="w-6 h-6 object-contain" />
            <span className="text-sm font-bold text-foreground tracking-tight">Data FilterFlow</span>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div 
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" 
                onClick={() => setMobileOpen(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
              <motion.aside 
                className="fixed top-0 left-0 bottom-0 z-50 w-64 flex flex-col" 
                style={{ background: 'hsl(var(--sidebar-bg))' }}
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                {sidebarContent}
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <aside className="w-60 flex-shrink-0 h-screen flex flex-col" style={{ background: 'hsl(var(--sidebar-bg))' }}>
      {sidebarContent}
    </aside>
  );
}
