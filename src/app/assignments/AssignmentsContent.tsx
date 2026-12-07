'use client';

import { useState, useEffect } from 'react';
import { Filter, LayoutGrid, List } from 'lucide-react';
import { useAssignments } from './useAssignments';
import { UpcomingAssignmentsSection } from './UpcomingAssignmentsSection';
import { AllAssignmentsList, type ViewMode } from './AllAssignmentsList';

interface AssignmentsContentProps {
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  unitFilter: string;
  onFilterOptions?: (options: { statuses: string[]; types: string[]; unitCodes: string[] }) => void;
  onRefreshRequest?: (refresh: () => void) => void;
}

function ViewToggle({ viewMode, onChange }: { viewMode: ViewMode; onChange: (m: ViewMode) => void }) {
  const btn = (mode: ViewMode, label: string, title: string, Icon: typeof List) => (
    <button
      type="button"
      onClick={() => onChange(mode)}
      aria-pressed={viewMode === mode}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
        viewMode === mode ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
      }`}
      title={title}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/30">
      {btn('compact', 'Compact', 'Compact rows', List)}
      {btn('cards', 'Cards', 'Card layout', LayoutGrid)}
    </div>
  );
}

export function AssignmentsContent({
  searchQuery,
  statusFilter,
  typeFilter,
  unitFilter,
  onFilterOptions,
  onRefreshRequest,
}: AssignmentsContentProps) {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'all'>('upcoming');
  const [viewMode, setViewMode] = useState<ViewMode>('compact');
  const [groupByUnit, setGroupByUnit] = useState(true);

  const {
    upcoming,
    allSorted,
    error,
    hasInitiallyLoaded,
    filterOptions,
    getUnitCode,
    refresh,
  } = useAssignments({ searchQuery, statusFilter, typeFilter, unitFilter });

  useEffect(() => {
    onFilterOptions?.(filterOptions);
  }, [onFilterOptions, filterOptions]);

  useEffect(() => {
    if (onRefreshRequest) onRefreshRequest(refresh);
  }, [onRefreshRequest, refresh]);

  // Only show skeleton on true first load; avoid showing it again on refocus/alt-tab
  if (!hasInitiallyLoaded) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="bg-card/50 backdrop-blur-sm border border-border rounded-lg p-6 animate-pulse"
          >
            <div className="h-5 w-48 bg-muted/50 rounded mb-3" />
            <div className="h-6 w-3/4 bg-muted/50 rounded mb-4" />
            <div className="h-4 w-full bg-muted/50 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-foreground"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-md border border-border bg-background px-3 py-1.5 font-medium hover:bg-muted"
          >
            Try again
          </button>
        </div>
      )}
      <div className="flex items-center gap-2 mb-6 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            activeTab === 'upcoming'
              ? 'bg-card border border-border border-b-0 -mb-px text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Upcoming
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            activeTab === 'all'
              ? 'bg-card border border-border border-b-0 -mb-px text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          All
        </button>
      </div>

      {activeTab === 'upcoming' && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {upcoming.dueSoon.length + upcoming.noDueDate.length} upcoming
                {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
              </span>
            </div>
            <ViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
          <UpcomingAssignmentsSection
            dueSoon={upcoming.dueSoon}
            noDueDate={upcoming.noDueDate}
            getUnitCode={getUnitCode}
            viewMode={viewMode}
          />
        </>
      )}

      {activeTab === 'all' && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {allSorted.length} assignment{allSorted.length !== 1 ? 's' : ''}
                {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={groupByUnit}
                  onChange={(e) => setGroupByUnit(e.target.checked)}
                  className="rounded border-border"
                />
                Group by Unit
              </label>
              <ViewToggle viewMode={viewMode} onChange={setViewMode} />
            </div>
          </div>
          <AllAssignmentsList
            assignments={allSorted}
            getUnitCode={getUnitCode}
            groupByUnit={groupByUnit}
            viewMode={viewMode}
          />
        </>
      )}
    </>
  );
}
