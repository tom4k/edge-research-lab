'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { LabData, PageVisibilityMap, LabSettings, Publication } from '@/lib/types';
import { DEFAULT_THEME, clearVisitorTheme, visitorTheme, withThemeMark } from '@/lib/theme';
import { seedData } from '@/lib/seedData';
import { Spinner } from '@/components/Loading';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'edgesys-lab-data-v1';

export type CollectionKey = 'research' | 'people' | 'publications' | 'patents' | 'gallery' | 'projects' | 'news';

interface DataContextType {
  data: LabData;
  /** True while any change is still on its way to the server. */
  isSaving: boolean;
  saveData: (message?: string) => void;
  updateSettings: (settings: Partial<LabSettings>) => void;
  togglePageActive: (pageKey: keyof PageVisibilityMap) => void;
  addItem: <K extends CollectionKey>(
    collection: K,
    item: Omit<NonNullable<LabData[K]>[number], 'id'>
  ) => void;
  updateItem: <K extends CollectionKey>(
    collection: K,
    id: string,
    updated: Partial<NonNullable<LabData[K]>[number]>
  ) => void;
  deleteItem: <K extends CollectionKey>(
    collection: K,
    id: string
  ) => void;
  reorderItems: <K extends CollectionKey>(
    collection: K,
    newItems: NonNullable<LabData[K]>
  ) => void;
  moveItem: <K extends CollectionKey>(
    collection: K,
    id: string,
    direction: 'up' | 'down'
  ) => void;
  setPersonPublications: (
    personId: string,
    personName: string,
    publications: Publication[],
    saved: { previousVersion?: number; version?: number }
  ) => void;
  /** Fetches the content as it is on the server now. Returns false if that failed. */
  reloadContent: () => Promise<boolean>;
  resetDemoData: () => void;
  importJSON: (jsonString: string) => boolean;
  exportJSON: () => void;
}

const DataContext = createContext<DataContextType>({
  data: seedData,
  isSaving: false,
  saveData: () => {},
  updateSettings: () => {},
  togglePageActive: () => {},
  addItem: () => {},
  updateItem: () => {},
  deleteItem: () => {},
  reorderItems: () => {},
  moveItem: () => {},
  setPersonPublications: () => {},
  reloadContent: async () => false,
  resetDemoData: () => {},
  importJSON: () => false,
  exportJSON: () => {}
});

function cloneSeed(): LabData {
  return JSON.parse(JSON.stringify(seedData));
}

export const DataProvider: React.FC<{ children: React.ReactNode; initialData?: LabData }> = ({
  children,
  initialData
}) => {
  const [data, setData] = useState<LabData>(initialData || seedData);
  const { toast } = useToast();
  const { user } = useAuth();

  // The server refuses a save that did not start from the newest content, so nobody undoes another
  // person's change. `staleSaves` marks the saves already queued when that happens: they are dropped.
  const version = useRef(initialData?.version);
  const staleSaves = useRef(0);

  const reloadContent = useCallback(async () => {
    try {
      const resData = await (await fetch('/api/content', { cache: 'no-store' })).json();
      if (!resData.success || !resData.data) return false;
      const content = resData.data;
      if (!content.settings.activePages) {
        content.settings.activePages = { ...seedData.settings.activePages };
      }
      if (!content.patents) {
        content.patents = [...seedData.patents];
      }
      if (!content.gallery) {
        content.gallery = [...(seedData.gallery || [])];
      }
      version.current = content.version;
      setData(content);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
      } catch {}
      return true;
    } catch {
      return false;
    }
  }, []);

  // Background fetch to keep client state revalidated, and again after signing in or out, because
  // admins also get the people who are hidden from the website.
  useEffect(() => {
    reloadContent();
  }, [reloadContent, user?.id]);

  // Show the visitor's own theme if they picked one, or the site's (light by default)
  useEffect(() => {
    if (typeof document !== 'undefined' && data?.settings) {
      const mode = visitorTheme() || data.settings.themeMode || DEFAULT_THEME;
      document.documentElement.dataset.theme = mode;
    }
  }, [data?.settings?.themeMode]);

  // Each save sends the whole document, so saves run one at a time to keep the newest last.
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [savesLeft, setSavesLeft] = useState(0);
  const isSaving = savesLeft > 0;

  // Closing the tab now would lose the change.
  useEffect(() => {
    if (!isSaving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isSaving]);

  const syncToDatabase = useCallback(
    (nextData: LabData, message: string) => {
      setSavesLeft((n) => n + 1);
      const startedAt = staleSaves.current;
      saveQueue.current = saveQueue.current.then(async () => {
        try {
          if (startedAt !== staleSaves.current) return;
          const res = await fetch('/api/content', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...nextData, version: version.current })
          });
          const result = await res.json().catch(() => ({}));
          if (res.ok && result.version) version.current = result.version;
          if (result.conflict) {
            staleSaves.current += 1;
            const reloaded = await reloadContent();
            toast(
              reloaded
                ? 'Not saved: someone else changed the content meanwhile. The newest version is loaded, please make your change again.'
                : 'Not saved: someone else changed the content meanwhile. Please reload this page.'
            );
            return;
          }
          toast(res.ok ? message : `Not saved: ${result.error || 'server error'}`);
        } catch {
          toast('Not saved: could not reach the server');
        } finally {
          setSavesLeft((n) => n - 1);
        }
      });
    },
    [toast, reloadContent]
  );

  const persist = useCallback(
    (nextData: LabData, message = 'Changes saved') => {
      setData(nextData);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
      } catch (err) {
        console.error('Failed to persist to localStorage', err);
      }
      syncToDatabase(nextData, message);
    },
    [syncToDatabase]
  );

  const saveData = useCallback(
    (message = 'Changes saved') => {
      persist({ ...data }, message);
    },
    [data, persist]
  );

  const updateSettings = useCallback(
    (newSettings: Partial<LabSettings>) => {
      // Setting the site's theme replaces this admin's own choice, so they see what visitors get.
      if (newSettings.themeMode) {
        clearVisitorTheme();
        document.documentElement.dataset.theme = newSettings.themeMode;
      }
      const updated = {
        ...data,
        settings: {
          ...data.settings,
          ...withThemeMark(newSettings),
          activePages: {
            ...data.settings.activePages,
            ...(newSettings.activePages || {})
          }
        }
      };
      persist(updated, 'Site settings updated');
    },
    [data, persist]
  );

  const togglePageActive = useCallback(
    (pageKey: keyof PageVisibilityMap) => {
      const currentActive = data.settings.activePages[pageKey];
      const nextActivePages = {
        ...data.settings.activePages,
        [pageKey]: !currentActive
      };

      const updated = {
        ...data,
        settings: {
          ...data.settings,
          activePages: nextActivePages
        }
      };

      const statusText = !currentActive ? 'activated' : 'deactivated';
      persist(updated, `Page "${pageKey}" ${statusText}`);
    },
    [data, persist]
  );

  const addItem = useCallback(
    <K extends CollectionKey>(
      collection: K,
      item: Omit<NonNullable<LabData[K]>[number], 'id'>
    ) => {
      const id = `id-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      // The home page news section orders papers and patents by the day they were added.
      const added = collection === 'publications' || collection === 'patents' ? { addedAt: new Date().toISOString().slice(0, 10) } : {};
      const newItem = { ...item, ...added, id } as NonNullable<LabData[K]>[number];
      const current = (data[collection] as any[]) || [];
      // Projects are listed last added first, as the server returns them.
      const updatedList = collection === 'projects' ? [newItem, ...current] : [...current, newItem];
      const updatedData = { ...data, [collection]: updatedList };
      persist(updatedData, 'Item added successfully');
    },
    [data, persist]
  );

  const updateItem = useCallback(
    <K extends CollectionKey>(
      collection: K,
      id: string,
      updatedFields: Partial<NonNullable<LabData[K]>[number]>
    ) => {
      const updatedList = ((data[collection] as any[]) || []).map((item) =>
        item.id === id ? { ...item, ...updatedFields } : item
      );
      const updatedData = { ...data, [collection]: updatedList };
      persist(updatedData, 'Item updated successfully');
    },
    [data, persist]
  );

  const deleteItem = useCallback(
    <K extends CollectionKey>(
      collection: K,
      id: string
    ) => {
      if (collection === 'people') {
        const personToDelete = (data.people || []).find((p) => p.id === id);
        const nameParts = (personToDelete?.name || '').trim().split(/\s+/).filter(Boolean);
        const lastName = nameParts.length > 0 ? nameParts[nameParts.length - 1].toLowerCase() : null;

        const updatedPeople = (data.people || []).filter((p) => p.id !== id);

        // Delete all corresponding publications linked to this person
        const updatedPublications = (data.publications || []).filter((pub) => {
          if (pub.personId === id) return false;
          if (!pub.personId && lastName && lastName.length >= 2 && pub.authors) {
            const authorsLower = pub.authors.toLowerCase();
            if (authorsLower.includes(lastName)) {
              return false;
            }
          }
          return true;
        });

        const deletedPubsCount = (data.publications || []).length - updatedPublications.length;
        const updatedData = {
          ...data,
          people: updatedPeople,
          publications: updatedPublications
        };

        const msg = deletedPubsCount > 0
          ? `Deleted researcher and ${deletedPubsCount} corresponding publication(s)`
          : 'Researcher deleted';

        persist(updatedData, msg);
        return;
      }

      const updatedList = (data[collection] || []).filter((item) => item.id !== id);
      const updatedData = { ...data, [collection]: updatedList };
      persist(updatedData, 'Item deleted');
    },
    [data, persist]
  );

  const setPersonPublications = useCallback(
    (personId: string, personName: string, newPubs: Publication[], saved: { previousVersion?: number; version?: number }) => {
      // The sync has already stored the papers, which raised the version. If anything else changed too,
      // the version stays behind and the save below reloads the newest content instead.
      if (saved.version && saved.previousVersion === version.current) version.current = saved.version;
      const lastName = personName.trim().split(/\s+/).filter(Boolean).pop()?.toLowerCase();
      const remaining = (data.publications || []).filter((p) => {
        if (p.personId === personId) return false;
        if (!p.personId && lastName && lastName.length >= 2 && p.authors) {
          if (p.authors.toLowerCase().includes(lastName)) return false;
        }
        return true;
      });
      const updatedPublications = [...remaining, ...newPubs];
      const updatedData = { ...data, publications: updatedPublications };
      persist(updatedData, `Synced ${newPubs.length} publication(s) from Google Scholar for ${personName}`);
    },
    [data, persist]
  );

  const reorderItems = useCallback(
    <K extends CollectionKey>(
      collection: K,
      newItems: NonNullable<LabData[K]>
    ) => {
      const updatedData = { ...data, [collection]: newItems };
      persist(updatedData, `Reordered ${collection}`);
    },
    [data, persist]
  );

  const moveItem = useCallback(
    <K extends CollectionKey>(
      collection: K,
      id: string,
      direction: 'up' | 'down'
    ) => {
      const list = [...((data[collection] as any[]) || [])];
      const index = list.findIndex((item) => item.id === id);
      if (index === -1) return;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= list.length) return;

      const [removed] = list.splice(index, 1);
      list.splice(targetIndex, 0, removed);

      const updatedData = { ...data, [collection]: list };
      persist(updatedData, 'Order updated');
    },
    [data, persist]
  );

  const resetDemoData = useCallback(() => {
    const fresh = cloneSeed();
    persist(fresh, 'Demo content restored');
  }, [persist]);

  const importJSON = useCallback(
    (jsonString: string): boolean => {
      try {
        const parsed = JSON.parse(jsonString);
        if (!parsed.settings || !parsed.people || !parsed.publications) {
          throw new Error('Invalid JSON structure');
        }
        if (!parsed.settings.activePages) {
          parsed.settings.activePages = { ...seedData.settings.activePages };
        }
        persist(parsed, 'Content imported successfully');
        return true;
      } catch {
        toast('Invalid content file format');
        return false;
      }
    },
    [persist, toast]
  );

  const exportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.settings.shortName.toLowerCase().replace(/\s+/g, '-')}-content.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Content exported to JSON');
  }, [data, toast]);

  return (
    <DataContext.Provider
      value={{
        data,
        isSaving,
        saveData,
        updateSettings,
        togglePageActive,
        addItem,
        updateItem,
        deleteItem,
        reorderItems,
        moveItem,
        setPersonPublications,
        reloadContent,
        resetDemoData,
        importJSON,
        exportJSON
      }}
    >
      {children}
      <div role="status">
        {isSaving && (
          <div className="save-status">
            <Spinner />
            Saving changes…
          </div>
        )}
      </div>
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);
