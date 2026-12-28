import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import ChatArea from './components/ChatArea';
import { ConfirmDialog } from './components/Modal';
import PreviewPanel from './components/PreviewPanel';
import SettingsModal from './components/SettingsModal';
import Sidebar from './components/Sidebar';
import Toaster from './components/Toast';
import { startAutoSave, useChatStore } from './store/useChatStore';
import { useUiStore } from './store/useUiStore';

// Dijaga di level modul agar StrictMode tidak memuat data dua kali
let loading: Promise<void> | undefined;

export default function App() {
  const theme = useChatStore((s) => s.settings.theme);
  const hydrated = useChatStore((s) => s.hydrated);

  useEffect(() => {
    const stopSaving = startAutoSave();
    loading ??= useChatStore.getState().hydrate();
    return stopSaving;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches));
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, hydrated]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const ui = useUiStore.getState();
      if (ui.settingsOpen || ui.confirm) return;
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useChatStore.getState().newChat();
      } else if (e.key === '/') {
        e.preventDefault();
        if (window.matchMedia('(min-width: 768px)').matches) ui.set({ sidebarOpen: !ui.sidebarOpen });
        else ui.set({ drawerOpen: !ui.drawerOpen });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh overflow-hidden">
        <Sidebar />
        <ChatArea />
        <PreviewPanel />
      </div>
      <SettingsModal />
      <ConfirmDialog />
      <Toaster />
    </MotionConfig>
  );
}
