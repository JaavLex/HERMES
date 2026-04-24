import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { API_ENDPOINTS } from '../config/api';
import { useAuth } from './AuthContext';

export interface Lookup {
  id: string;
  key: string;
  label: string;
  labelFr?: string | null;
  labelDe?: string | null;
  labelIt?: string | null;
  order: number;
}

export type LookupTypeKey = 'rank' | 'function' | 'license' | 'vehicleType' | 'trailerType';

interface LookupsState {
  rank: Lookup[];
  function: Lookup[];
  license: Lookup[];
  vehicleType: Lookup[];
  trailerType: Lookup[];
}

const EMPTY: LookupsState = { rank: [], function: [], license: [], vehicleType: [], trailerType: [] };

interface LookupsContextValue extends LookupsState {
  loading: boolean;
  refresh: () => Promise<void>;
  getLabel: (type: LookupTypeKey, key: string) => string;
}

const LookupsContext = createContext<LookupsContextValue | undefined>(undefined);

export function LookupsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const [state, setState] = useState<LookupsState>(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setState(EMPTY);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.lookups, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setState({
          rank: data.rank ?? [],
          function: data.function ?? [],
          license: data.license ?? [],
          vehicleType: data.vehicleType ?? [],
          trailerType: data.trailerType ?? [],
        });
      }
    } catch (err) {
      console.error('Failed to load lookups:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getLabel = useCallback(
    (type: LookupTypeKey, key: string): string => {
      const list = state[type];
      const row = list.find((r) => r.key === key);
      if (!row) return key; // fallback to raw key if unknown
      const lang = i18n.language?.slice(0, 2);
      if (lang === 'fr' && row.labelFr) return row.labelFr;
      if (lang === 'de' && row.labelDe) return row.labelDe;
      if (lang === 'it' && row.labelIt) return row.labelIt;
      return row.label;
    },
    [state, i18n.language]
  );

  return (
    <LookupsContext.Provider value={{ ...state, loading, refresh, getLabel }}>
      {children}
    </LookupsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLookups() {
  const ctx = useContext(LookupsContext);
  if (!ctx) throw new Error('useLookups must be used within LookupsProvider');
  return ctx;
}
