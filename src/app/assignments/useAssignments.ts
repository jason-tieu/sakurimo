'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSession } from '@/lib/supabase/SupabaseProvider';
import { mapDbAssignmentToUiModel } from '@/lib/assignments';
import type { ApiAssignment, ListAssignment } from '@/lib/assignments';

const DUE_SOON_DAYS = 14;

function isDueSoon(dueAt: string | null): boolean {
  if (dueAt == null) return false;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return false;
  const now = Date.now();
  const in14 = now + DUE_SOON_DAYS * 24 * 60 * 60 * 1000;
  return d.getTime() >= now && d.getTime() <= in14;
}

function isNoDueDate(dueAt: string | null): boolean {
  return dueAt == null || dueAt === '';
}

export interface UpcomingSections {
  dueSoon: ListAssignment[];
  noDueDate: ListAssignment[];
}

export interface UseAssignmentsOptions {
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  unitFilter: string;
}

export function useAssignments(options: UseAssignmentsOptions) {
  const { searchQuery, statusFilter, typeFilter, unitFilter } = options;
  const { session } = useSession();
  const [rawAssignments, setRawAssignments] = useState<ListAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchAssignments = useCallback(async () => {
    const token = session?.access_token;
    if (!token) {
      setRawAssignments([]);
      setError(null);
      setLoading(false);
      setHasInitiallyLoaded(true);
      return;
    }
    try {
      const res = await fetch('/api/assignments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && Array.isArray(data.assignments)) {
        setRawAssignments((data.assignments as ApiAssignment[]).map(mapDbAssignmentToUiModel));
        setError(null);
      } else {
        // Keep the last good list so a failed refresh doesn't wipe the screen.
        setError(data?.error ?? `Couldn't load assignments (HTTP ${res.status}).`);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
      setHasInitiallyLoaded(true);
    }
  }, [session?.access_token]);

  useEffect(() => {
    if (session === undefined) return;
    setLoading(true);
    fetchAssignments();
  }, [session, fetchAssignments, refreshTrigger]);

  const getUnitCode = useCallback(
    (unitId: string): string => {
      const a = rawAssignments.find((x) => x.unitId === unitId);
      return a?.unitCode ?? 'N/A';
    },
    [rawAssignments]
  );

  const filtered = useMemo(() => {
    let list = rawAssignments;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.unitCode ?? getUnitCode(a.unitId)).toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      list = list.filter((a) => a.status === statusFilter);
    }
    if (typeFilter !== 'all') {
      list = list.filter((a) => a.type === typeFilter);
    }
    if (unitFilter !== 'all') {
      list = list.filter((a) => (a.unitCode ?? getUnitCode(a.unitId)) === unitFilter);
    }
    return list;
  }, [rawAssignments, searchQuery, statusFilter, typeFilter, unitFilter, getUnitCode]);

  const upcoming: UpcomingSections = useMemo(() => {
    const dueSoon: ListAssignment[] = [];
    const noDueDate: ListAssignment[] = [];
    for (const a of filtered) {
      if (isDueSoon(a.dueAt)) dueSoon.push(a);
      else if (isNoDueDate(a.dueAt)) noDueDate.push(a);
    }
    dueSoon.sort((a, b) => (a.dueAt && b.dueAt ? new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime() : 0));
    noDueDate.sort((a, b) => a.title.localeCompare(b.title));
    return { dueSoon, noDueDate };
  }, [filtered]);

  const allSorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (a.dueAt == null && b.dueAt == null) return a.title.localeCompare(b.title);
      if (a.dueAt == null) return 1;
      if (b.dueAt == null) return -1;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    });
  }, [filtered]);

  const filterOptions = useMemo(() => {
    const statuses = Array.from(new Set(rawAssignments.map((a) => a.status).filter(Boolean))).sort();
    const types = Array.from(new Set(rawAssignments.map((a) => a.type).filter(Boolean))).sort();
    const unitCodes = Array.from(
      new Set(rawAssignments.map((a) => a.unitCode ?? '').filter((c) => c && c !== 'N/A'))
    ).sort();
    return { statuses, types, unitCodes };
  }, [rawAssignments]);

  const refresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return {
    assignments: rawAssignments,
    filtered,
    upcoming,
    allSorted,
    loading,
    error,
    hasInitiallyLoaded,
    filterOptions,
    getUnitCode,
    refresh,
    fetchAssignments,
  };
}
