'use client';

import React, { createContext, useContext, useCallback, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import {
  INITIAL_MENU_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_NFC_TAGS,
  INITIAL_ORDERS,
  INITIAL_REORDER_REQUESTS,
  INITIAL_SETTINGS,
  INITIAL_TAP_LOGS,
  INITIAL_VENUES,
} from './seed-data';
import type {
  CardReorderRequest,
  MenuCategory,
  MenuItem,
  NfcTag,
  Order,
  OrderStatus,
  TagActionType,
  TagCardType,
  TagStatus,
  TapLog,
  Venue,
  WorkspaceSettings,
} from './types';

interface TapBiteStoreState {
  venues: Venue[];
  tags: NfcTag[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  tapLogs: TapLog[];
  reorderRequests: CardReorderRequest[];
  settings: WorkspaceSettings;
}

const DEFAULT_STATE: TapBiteStoreState = {
  venues: INITIAL_VENUES,
  tags: INITIAL_NFC_TAGS,
  categories: INITIAL_MENU_CATEGORIES,
  menuItems: INITIAL_MENU_ITEMS,
  orders: INITIAL_ORDERS,
  tapLogs: INITIAL_TAP_LOGS,
  reorderRequests: INITIAL_REORDER_REQUESTS,
  settings: INITIAL_SETTINGS,
};

interface TapBiteContextValue extends TapBiteStoreState {
  isHydrated: boolean;
  addVenue: (venue: Omit<Venue, 'id' | 'createdAt' | 'slug' | 'ownerEmail' | 'isActive'>) => Venue;
  addTag: (input: {
    uid: string;
    venueId: string;
    tableLabel: string;
    cardType: TagCardType;
    actionType: TagActionType;
    customUrl?: string;
  }) => NfcTag;
  updateTag: (id: string, patch: Partial<NfcTag>) => void;
  toggleTagStatus: (id: string, nextStatus: TagStatus) => void;
  recordTap: (nfcUid: string, actionOverride?: TagActionType) => TapLog | null;
  submitReorder: (input: {
    venueId: string;
    preProgrammedQty: number;
    blankQty: number;
  }) => CardReorderRequest;
  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  mergeServerOrders: (serverOrders: Order[]) => void;
  updateSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
  resetDemoData: () => void;
}

const TapBiteContext = createContext<TapBiteContextValue | null>(null);
const STORAGE_KEY = 'tapbite_nfc_cafe_state_v1';

export function TapBiteProvider({ children }: { children: React.ReactNode }) {
  const [state, setState, isHydrated] = useLocalStorage<TapBiteStoreState>(
    STORAGE_KEY,
    DEFAULT_STATE
  );

  // Sync changes across tabs (e.g., customer order on /menu/[uid] updates /dashboard/orders)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as TapBiteStoreState;
          setState(parsed);
        } catch {
          // Ignore malformed storage events
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [setState]);

  const addVenue = useCallback(
    (input: Omit<Venue, 'id' | 'createdAt' | 'slug' | 'ownerEmail' | 'isActive'>) => {
      const slugBase = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const venue: Venue = {
        ...input,
        id: `ven-${Date.now()}`,
        slug: `${slugBase}-${Math.floor(100 + Math.random() * 899)}`,
        ownerEmail: state.settings.email,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        venues: [...prev.venues, venue],
      }));
      return venue;
    },
    [setState, state.settings.email]
  );

  const addTag = useCallback(
    (input: {
      uid: string;
      venueId: string;
      tableLabel: string;
      cardType: TagCardType;
      actionType: TagActionType;
      customUrl?: string;
    }) => {
      const tag: NfcTag = {
        id: `tag-${Date.now()}`,
        uid: input.uid.trim().toUpperCase(),
        venueId: input.venueId,
        tableLabel: input.tableLabel.trim(),
        cardType: input.cardType,
        actionType: input.actionType,
        customUrl: input.customUrl?.trim() || undefined,
        status: 'active',
        tapsToday: 0,
        totalTaps: 0,
        lastTappedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        tags: [tag, ...prev.tags],
      }));
      return tag;
    },
    [setState]
  );

  const updateTag = useCallback(
    (id: string, patch: Partial<NfcTag>) => {
      setState((prev) => ({
        ...prev,
        tags: prev.tags.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [setState]
  );

  const toggleTagStatus = useCallback(
    (id: string, nextStatus: TagStatus) => {
      updateTag(id, { status: nextStatus });
    },
    [updateTag]
  );

  const recordTap = useCallback(
    (nfcUid: string, actionOverride?: TagActionType) => {
      const targetTag = state.tags.find(
        (t) => t.uid.toLowerCase() === nfcUid.toLowerCase()
      );
      if (!targetTag) return null;
      const venue = state.venues.find((v) => v.id === targetTag.venueId);
      const nowIso = new Date().toISOString();
      const tapLog: TapLog = {
        id: `tap-${Date.now()}`,
        nfcUid: targetTag.uid,
        venueId: targetTag.venueId,
        venueName: venue?.name || 'Café Venue',
        tableLabel: targetTag.tableLabel,
        actionType: actionOverride || targetTag.actionType,
        timestamp: nowIso,
        convertedToOrder: false,
      };
      setState((prev) => ({
        ...prev,
        tags: prev.tags.map((t) =>
          t.id === targetTag.id
            ? {
                ...t,
                tapsToday: t.tapsToday + 1,
                totalTaps: t.totalTaps + 1,
                lastTappedAt: nowIso,
              }
            : t
        ),
        tapLogs: [tapLog, ...prev.tapLogs].slice(0, 40),
      }));
      return tapLog;
    },
    [setState, state.tags, state.venues]
  );

  const submitReorder = useCallback(
    (input: { venueId: string; preProgrammedQty: number; blankQty: number }) => {
      const venue = state.venues.find((v) => v.id === input.venueId);
      const totalInr = input.preProgrammedQty * 25 + input.blankQty * 15;
      const req: CardReorderRequest = {
        id: `REQ-${Math.floor(105 + Math.random() * 890)}`,
        venueId: input.venueId,
        venueName: venue?.name || 'Chai & Chill',
        preProgrammedQty: input.preProgrammedQty,
        blankQty: input.blankQty,
        totalInr,
        status: 'requested_demo',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        reorderRequests: [req, ...prev.reorderRequests],
      }));
      return req;
    },
    [setState, state.venues]
  );

  const addOrder = useCallback(
    (order: Order) => {
      setState((prev) => {
        if (prev.orders.some((o) => o.orderNumber === order.orderNumber)) {
          return prev;
        }
        const tapLog: TapLog = {
          id: `tap-${Date.now()}`,
          nfcUid: order.nfcUid,
          venueId: order.venueId,
          venueName: order.venueName,
          tableLabel: order.tableLabel,
          actionType: 'menu',
          timestamp: order.createdAt,
          convertedToOrder: true,
          amountInr: order.totalInr,
        };
        return {
          ...prev,
          orders: [order, ...prev.orders],
          tapLogs: [tapLog, ...prev.tapLogs].slice(0, 40),
          tags: prev.tags.map((t) =>
            t.uid === order.nfcUid
              ? {
                  ...t,
                  tapsToday: t.tapsToday + 1,
                  totalTaps: t.totalTaps + 1,
                  lastTappedAt: order.createdAt,
                }
              : t
          ),
        };
      });
    },
    [setState]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      try {
        await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
      } catch {
        // Local state already updated
      }
    },
    [setState]
  );

  const mergeServerOrders = useCallback(
    (serverOrders: Order[]) => {
      if (!serverOrders?.length) return;
      setState((prev) => {
        const existingMap = new Map(prev.orders.map((o) => [o.orderNumber, o]));
        let changed = false;
        for (const so of serverOrders) {
          const existing = existingMap.get(so.orderNumber);
          if (!existing) {
            existingMap.set(so.orderNumber, so);
            changed = true;
          }
        }
        if (!changed) return prev;
        const merged = Array.from(existingMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        return { ...prev, orders: merged };
      });
    },
    [setState]
  );

  const updateSettings = useCallback(
    async (patch: Partial<WorkspaceSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      try {
        await fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
      } catch {
        // Local state already updated
      }
    },
    [setState]
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
  }, [setState]);

  return (
    <TapBiteContext.Provider
      value={{
        ...state,
        isHydrated,
        addVenue,
        addTag,
        updateTag,
        toggleTagStatus,
        recordTap,
        submitReorder,
        addOrder,
        updateOrderStatus,
        mergeServerOrders,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </TapBiteContext.Provider>
  );
}

export function useTapBite() {
  const ctx = useContext(TapBiteContext);
  if (!ctx) {
    throw new Error('useTapBite must be used within TapBiteProvider');
  }
  return ctx;
}
