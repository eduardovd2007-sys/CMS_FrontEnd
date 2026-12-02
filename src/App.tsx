import { useCoreViewModel } from '@core/viewmodel/useCoreViewModel';
import { AppShell } from '@core/view/AppShell';
import { AuthGateView } from '@core/view/AuthGateView';
import { AddManagedSiteModal } from '@core/view/AddManagedSiteModal';
import { DashboardView } from '@dashboard/view/DashboardView';
import { EditorView } from '@editor/view/EditorView';
import { TemplatesView } from '@templates/view/TemplatesView';

export function App() {
  const core = useCoreViewModel();

  if (!core.isAuthenticated) {
    return (
      <AuthGateView
        sites={core.sites}
        activeSite={core.activeSite}
        backendOnline={core.backendOnline}
        theme={core.theme}
        loading={core.authLoading}
        error={core.authError}
        onSelectSite={core.selectSite}
        onToggleTheme={core.toggleTheme}
        onSubmitToken={core.login}
      />
    );
  }

  return (
    <>
      <AppShell
        activeModule={core.activeModule}
        theme={core.theme}
        navCollapsed={core.navCollapsed}
        toasts={core.toasts}
        sites={core.sites}
        activeSite={core.activeSite}
        backendOnline={core.backendOnline}
        onNavigate={core.navigateTo}
        onSelectSite={core.selectSite}
        onOpenAddSite={() => core.setIsAddSiteModalOpen(true)}
        onRemoveSite={core.removeManagedSite}
        onToggleTheme={core.toggleTheme}
        onToggleNavCollapsed={core.toggleNavCollapsed}
        onLogout={() => core.logout()}
      >
        {core.activeModule === 'dashboard' ? (
          <DashboardView
            token={core.token}
            sites={core.sites}
            activeSite={core.activeSite}
            onSelectSite={core.selectSite}
            onOpenAddSite={() => core.setIsAddSiteModalOpen(true)}
            onToggleTheme={core.toggleTheme}
            onNotify={core.notify}
            onUnauthorized={(msg) => core.logout(msg)}
            onOpenEditor={() => core.navigateTo('editor')}
          />
        ) : core.activeModule === 'templates' ? (
          <TemplatesView
            onOpenEditor={() => core.navigateTo('editor')}
            onToggleTheme={core.toggleTheme}
            onNotify={core.notify}
          />
        ) : (
          <EditorView
            token={core.token}
            activeSite={core.activeSite}
            onOpenAddSite={() => core.setIsAddSiteModalOpen(true)}
            onToggleTheme={core.toggleTheme}
            onNotify={core.notify}
            onUnauthorized={(msg) => core.logout(msg)}
          />
        )}
      </AppShell>

      <AddManagedSiteModal
        isOpen={core.isAddSiteModalOpen}
        onClose={() => core.setIsAddSiteModalOpen(false)}
        onSave={core.addManagedSite}
      />
    </>
  );
}

export default App;
