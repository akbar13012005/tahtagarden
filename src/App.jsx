import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useTahtagarden } from './hooks/useTahtagarden';
import { AuroraBackground } from './components/AuroraBackground';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { PlantsView } from './components/PlantsView';
import { AutomationView } from './components/AutomationView';
import { ReportsView } from './components/ReportsView';
import { WifiView } from './components/WifiView';
import { OtaView } from './components/OtaView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tahtagarden_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [forceAuthModal, setForceAuthModal] = useState(false);
  const [toast, setToast] = useState(null);

  const tg = useTahtagarden();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('tahtagarden_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const notify = useCallback((message, kind = 'success') => {
    setToast({ message, kind, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  if (!tg.authReady) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <AuroraBackground />
        <div className="relative z-10 glass-card rounded-2xl px-6 py-4 text-sm font-medium text-[#0F2F26] dark:text-emerald-100">
          Menghubungkan ke Tahtagarden IoT...
        </div>
      </div>
    );
  }

  if (tg.isAccessRevoked) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-5">
        <AuroraBackground />
        <div className="relative z-10 max-w-md w-full glass-card rounded-3xl p-7 text-center space-y-4">
          <h1 className="font-editorial text-2xl font-semibold text-[#0F2F26] dark:text-white">
            Akses Akun Dinonaktifkan
          </h1>
          <p className="text-xs text-emerald-950/70 dark:text-emerald-200/70 leading-relaxed">
            Akun <span className="font-mono-num font-semibold">{tg.user?.email}</span> saat ini
            berstatus nonaktif oleh Super Admin Tahtagarden. Hubungi admin utama untuk mengaktifkan
            kembali akses Anda.
          </p>
          <button
            type="button"
            onClick={tg.logout}
            className="px-5 py-2.5 rounded-xl bg-[#0F2E26] dark:bg-emerald-500 text-white dark:text-[#06150F] text-xs font-semibold cursor-pointer"
          >
            Keluar &amp; Ganti Akun
          </button>
        </div>
      </div>
    );
  }

  if (!tg.isUnlocked || forceAuthModal) {
    return (
      <AuthGate
        theme={theme}
        allowPublicSignup={tg.allowPublicSignup}
        onToggleTheme={toggleTheme}
        onLogin={async (email, password) => {
          await tg.loginWithEmail(email, password);
          setForceAuthModal(false);
          notify('Berhasil masuk sebagai admin Firebase.');
        }}
        onRegister={async (email, password, displayName) => {
          await tg.registerWithEmail(email, password, displayName);
          setForceAuthModal(false);
          notify('Akun admin Firebase berhasil dibuat.');
        }}
        onSendPasswordReset={tg.sendPasswordReset}
        onGuestContinue={() => {
          tg.enterGuestMode();
          setForceAuthModal(false);
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex">
      {/* Slowly moving green aurora background */}
      <AuroraBackground />

      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        device={tg.data.device}
        wifi={tg.data.wifi}
        fbConnected={tg.fbConnected}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={tg.user}
        onLogout={async () => {
          await tg.logout();
          notify('Anda telah keluar dari sesi admin.');
        }}
        onOpenAuth={() => setForceAuthModal(true)}
      />

      {/* Main Workspace */}
      <main className="relative z-10 flex-1 min-w-0 px-4 sm:px-7 lg:px-9 py-6 max-w-[1440px] mx-auto w-full">
        <Header
          activeTab={activeTab}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobile={() => setMobileMenuOpen(true)}
          data={tg.data}
          fbConnected={tg.fbConnected}
        />

        {activeTab === 'dashboard' && (
          <DashboardView
            data={tg.data}
            theme={theme}
            hasRemoteData={tg.hasRemoteData}
            dbError={tg.dbError}
            pumpElapsedSec={tg.pumpElapsedSec}
            onSeedData={async () => {
              await tg.seedInitialData();
              notify('Data awal /tahtagarden berhasil diinisialisasi ke Firebase RTDB.');
            }}
            onSetMode={async (mode) => {
              await tg.setControlMode(mode);
              notify(
                mode === 'manual'
                  ? 'Mode Manual aktif — pompa kini dikontrol langsung tanpa dipengaruhi sensor.'
                  : 'Mode Otomatis aktif — pompa kembali mengikuti sensor YL-69.'
              );
            }}
            onSetManualPump={async (on) => {
              await tg.setManualPump(on);
              notify(on ? 'Pompa DC 5V dihidupkan (Manual).' : 'Pompa DC 5V dimatikan (Manual).');
            }}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'plants' && (
          <PlantsView
            data={tg.data}
            theme={theme}
            onUpdateCalibration={tg.updateCalibration}
            onNotify={notify}
          />
        )}

        {activeTab === 'automation' && (
          <AutomationView
            data={tg.data}
            pumpElapsedSec={tg.pumpElapsedSec}
            onSetMode={async (mode) => {
              await tg.setControlMode(mode);
              notify(
                mode === 'manual'
                  ? 'Mode Manual aktif — mengabaikan data sensor.'
                  : 'Mode Otomatis aktif — mengikuti sensor YL-69.'
              );
            }}
            onSetManualPump={async (on) => {
              await tg.setManualPump(on);
              notify(on ? 'Pompa DC 5V dihidupkan (Manual).' : 'Pompa DC 5V dimatikan (Manual).');
            }}
            onUpdateThresholds={tg.updateThresholds}
            onNotify={notify}
          />
        )}

        {activeTab === 'reports' && <ReportsView data={tg.data} onNotify={notify} />}

        {activeTab === 'wifi' && (
          <WifiView
            data={tg.data}
            onRequestScan={tg.requestWifiScan}
            onSwitchWifi={tg.switchWifiNetwork}
            onCancelSwitch={tg.cancelWifiSwitch}
            onAddSavedWifi={tg.addSavedWifi}
            onRemoveSavedWifi={tg.removeSavedWifi}
            onTriggerApMode={tg.triggerApPortalMode}
            onNotify={notify}
          />
        )}

        {activeTab === 'ota' && (
          <OtaView
            data={tg.data}
            fbConnected={tg.fbConnected}
            onDispatchOta={tg.dispatchOtaUpdate}
            onResetOta={async () => {
              await tg.resetOtaStatus();
              notify('Status OTA berhasil direset ke posisi siap.');
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            data={tg.data}
            fbConnected={tg.fbConnected}
            user={tg.user}
            allowPublicSignup={tg.allowPublicSignup}
            onSeedData={tg.seedInitialData}
            onSimulateSensors={tg.simulateSensors}
            onOpenAuth={() => setForceAuthModal(true)}
            onLogout={async () => {
              await tg.logout();
              notify('Anda telah keluar dari sesi admin.');
            }}
            onCreateAdmin={tg.createAdminUser}
            onUpdateAdmin={tg.updateAdminUser}
            onRemoveAdmin={tg.removeAdminUser}
            onSendPasswordReset={tg.sendPasswordReset}
            onTogglePublicSignup={tg.setAllowPublicSignup}
            onNotify={notify}
          />
        )}
      </main>

      {/* Toast Feedback Notification */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-5 right-5 z-50 max-w-sm glass-card rounded-2xl px-4 py-3 flex items-start gap-2.5 shadow-2xl border-emerald-500/35"
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          )}
          <p className="text-xs font-medium text-[#0F2F26] dark:text-emerald-50 leading-relaxed">
            {toast.message}
          </p>
        </div>
      )}
    </div>
  );
}
