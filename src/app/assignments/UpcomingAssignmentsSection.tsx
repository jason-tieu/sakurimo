'use client';

import { useState, useMemo, useRef, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ListAssignment } from '@/lib/assignments';
import { getStatusColor, getTypeColor } from '@/lib/assignments';
import { AssignmentCard } from '@/components/AssignmentCard';
import { AssignmentRow } from '@/components/AssignmentRow';
import type { ViewMode } from './AllAssignmentsList';

const UPCOMING_LIST_HEIGHT = 'min(65vh, 720px)';
const ROW_COMPACT_HEIGHT = 60;
const ROW_HEADER_HEIGHT = 44;

interface SectionProps {
  title: string;
  count: number;
  assignments: ListAssignment[];
  defaultOpen?: boolean;
  getUnitCode: (unitId: string) => string;
}

function Section({ title, count, assignments, defaultOpen = true, getUnitCode }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isCollapsible = !defaultOpen;

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => isCollapsible && setOpen((o) => !o)}
        className={`flex items-center gap-2 w-full text-left py-2 px-0 ${isCollapsible ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
        aria-expanded={open}
      >
        {isCollapsible && (open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />)}
        <h2 className="text-lg font-semibold text-foreground">
          {title} ({count})
        </h2>
      </button>
      {open && (
        <div className="mt-3 space-y-4">
          {assignments.map((a) => (
            <AssignmentCard
              key={a.id}
              assignment={a}
              statusClass={getStatusColor(a.status)}
              typeClass={getTypeColor(a.type)}
              unitCodeDisplay={a.unitCode ?? getUnitCode(a.unitId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type UpcomingFlattenItem =
  | { type: 'header'; title: string; count: number }
  | { type: 'row'; assignment: ListAssignment };

export interface UpcomingAssignmentsSectionProps {
  dueSoon: ListAssignment[];
  noDueDate: ListAssignment[];
  getUnitCode: (unitId: string) => string;
  viewMode: ViewMode;
}

export function UpcomingAssignmentsSection({
  dueSoon,
  noDueDate,
  getUnitCode,
  viewMode,
}: UpcomingAssignmentsSectionProps) {
  const hasDueSoon = dueSoon.length > 0;
  const hasNoDueDate = noDueDate.length > 0;

  const parentRef = useRef<HTMLDivElement>(null);

  const flatItems = useMemo((): UpcomingFlattenItem[] => {
    if (viewMode !== 'compact') return [];
    const out: UpcomingFlattenItem[] = [];
    if (hasDueSoon) {
      out.push({ type: 'header', title: 'Due Soon (Next 14 Days)', count: dueSoon.length });
      for (const a of dueSoon) out.push({ type: 'row', assignment: a });
    }
    if (hasNoDueDate) {
      out.push({ type: 'header', title: 'No Due Date', count: noDueDate.length });
      for (const a of noDueDate) out.push({ type: 'row', assignment: a });
    }
    return out;
  }, [viewMode, hasDueSoon, hasNoDueDate, dueSoon, noDueDate]);

  const estimateSize = useCallback((index: number) => {
    const item = flatItems[index];
    return item?.type === 'header' ? ROW_HEADER_HEIGHT : ROW_COMPACT_HEIGHT;
  }, [flatItems]);

  const rowVirtualizer = useVirtualizer({
    count: flatItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize,
    getItemKey: (index) => {
      const item = flatItems[index];
      return item?.type === 'header' ? `header-${item.title}` : item!.assignment.id;
    },
    overscan: 5,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  if (!hasDueSoon && !hasNoDueDate) {
    return (
      <div className="text-center py-12 text-muted-foreground" style={{ height: UPCOMING_LIST_HEIGHT }}>
        <p>No upcoming assignments match your filters.</p>
      </div>
    );
  }

  if (viewMode === 'compact') {
    return (
      <div className="relative" style={{ height: UPCOMING_LIST_HEIGHT }}>
        <div ref={parentRef} className="overflow-auto h-full scrollbar-none">
          <div style={{ height: totalSize, width: '100%', position: 'relative' }}>
            {virtualItems.map((virtualRow) => {
              const item = flatItems[virtualRow.index];
              if (!item) return null;
              if (item.type === 'header') {
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: ROW_HEADER_HEIGHT,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-muted/30 border-b border-border font-medium text-foreground text-sm"
                  >
                    {item.title} ({item.count})
                  </div>
                );
              }
              const rowHeight = virtualRow.size ?? ROW_COMPACT_HEIGHT;
              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: rowHeight,
                    transform: `translateY(${virtualRow.start}px)`,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                  }}
                >
                  <div className="h-full min-h-0 w-full">
                    <AssignmentRow assignment={item.assignment} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent"
          aria-hidden
        />
      </div>
    );
  }

  return (
    <div className="overflow-auto scrollbar-none" style={{ height: UPCOMING_LIST_HEIGHT }}>
      <div className="space-y-0 pr-2">
        {hasDueSoon && (
          <Section
            title="Due Soon (Next 14 Days)"
            count={dueSoon.length}
            assignments={dueSoon}
            defaultOpen={true}
            getUnitCode={getUnitCode}
          />
        )}
        {hasNoDueDate && (
          <Section
            title="No Due Date"
            count={noDueDate.length}
            assignments={noDueDate}
            defaultOpen={false}
            getUnitCode={getUnitCode}
          />
        )}
      </div>
    </div>
  );
}
