import React, { useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { useStore } from './store/useStore';
import { useRoute } from './lib/router';
import { ToastStack } from './components/ui/Toast';
import { Dashboard } from './views/Dashboard/Dashboard';
import { ProjectShell } from './views/Project/ProjectShell';
import { ManuscriptView } from './views/Manuscript/ManuscriptView';
import { TimelineView } from './views/Timeline/TimelineView';
import { CharactersView } from './views/Characters/CharactersView';
import { PlacesView } from './views/Places/PlacesView';
import { BoardView } from './views/Board/BoardView';
import { WorkshopView } from './views/Workshop/WorkshopView';
import { PrintView } from './views/Print/PrintView';

export function App() {
  const init = useStore((s) => s.init);
  const initialized = useStore((s) => s.initialized);
  const flushAll = useStore((s) => s.flushAllDocSaves);
  const unloadProject = useStore((s) => s.unloadProject);
  const route = useRoute();

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (route.view === 'dashboard') {
      unloadProject();
    }
  }, [route.view, unloadProject]);

  useEffect(() => {
    const onUnload = () => {
      void flushAll();
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') void flushAll();
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [flushAll]);

  return (
    <MotionConfig reducedMotion="user">
      {!initialized ? (
        <div className="h-screen flex items-center justify-center bg-bg text-ink-2 text-sm">
          Apertura dello scrittoio…
        </div>
      ) : route.view === 'dashboard' ? (
        <Dashboard />
      ) : route.view === 'print' ? (
        <PrintView
          projectId={route.projectId}
          initialFormat={route.format}
        />
      ) : (
        <ProjectShell
          projectId={route.projectId}
          section={route.section}
          itemId={route.itemId}
        >
          {route.section === 'manoscritto' ? (
            <ManuscriptView itemId={route.itemId} />
          ) : route.section === 'timeline' ? (
            <TimelineView itemId={route.itemId} />
          ) : route.section === 'personaggi' ? (
            <CharactersView itemId={route.itemId} />
          ) : route.section === 'luoghi' ? (
            <PlacesView itemId={route.itemId} />
          ) : route.section === 'bacheca' ? (
            <BoardView />
          ) : (
            <WorkshopView />
          )}
        </ProjectShell>
      )}
      <ToastStack />
    </MotionConfig>
  );
}

export default App;
