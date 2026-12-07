'use client';

import { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ListAssignment } from '@/lib/assignments';
import { getStatusColor, getTypeColor } from '@/lib/assignments';
import { AssignmentCard } from '@/components/AssignmentCard';
import { AssignmentRow } from '@/components/AssignmentRow';

const ROW_COMPACT_HEIGHT = 60;
const ROW_HEADER_HEIGHT = 44;
const ROW_CARD_HEIGHT = 220;
const ROW_CARD_GAP = 16;

type FlattenItem =
  | { type: 'header'; unitCode: string; count: number; unitId: string }
  | { type: 'row'; assignment: ListAssignment };

export type ViewMode = 'compact' | 'cards';

interface AllAssignmentsListProps {
  assignments: ListAssignment[];
  getUnitCode: (unitId: string) => string;
  groupByUnit: boolean;
  viewMode: ViewMode;
}

export function AllAssignmentsList({
  assignments,
  getUnitCode,
  groupByUnit = true,
  viewMode,
}: AllAssignmentsListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [closedUnits, setClosedUnits] = useState<Set<string>>(new Set());
  const hasInitializedClosed = useRef(false);

  const unitCodesOrder = useMemo(() => {
    if (!groupByUnit || assignments.length === 0) return [];
    const codes = Array.from(
      new Set(assignments.map((a) => a.unitCode ?? getUnitCode(a.unitId)))
    ).sort();
    return codes;
  }, [assignments, groupByUnit, getUnitCode]);

  useEffect(() => {
    if (!groupByUnit || unitCodesOrder.length === 0 || hasInitializedClosed.current) return;
    hasInitializedClosed.current = true;
    setClosedUnits(new Set(unitCodesOrder.slice(1)));
  }, [groupByUnit, unitCodesOrder]);

  const toggleUnit = useCallback((unitCode: string) => {
    setClosedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitCode)) next.delete(unitCode);
      else next.add(unitCode);
      return next;
    });
  }, []);

  const flatItems = useMemo((): FlattenItem[] => {
    if (!groupByUnit) {
      return assignments.map((a) => ({ type: 'row' as const, assignment: a }));
    }
    const byUnit = new Map<string, ListAssignment[]>();
    for (const a of assignments) {
      const code = a.unitCode ?? getUnitCode(a.unitId);
      if (!byUnit.has(code)) byUnit.set(code, []);
      byUnit.get(code)!.push(a);
    }
    const sortedUnits = Array.from(byUnit.entries()).sort(([a], [b]) => a.localeCompare(b));
    const out: FlattenItem[] = [];
    for (const [unitCode, list] of sortedUnits) {
      const unitId = list[0]?.unitId ?? '';
      out.push({ type: 'header', unitCode, count: list.length, unitId });
      const isOpen = !closedUnits.has(unitCode);
      if (isOpen) {
        for (const a of list) out.push({ type: 'row', assignment: a });
      }
    }
    return out;
  }, [assignments, groupByUnit, getUnitCode, closedUnits]);

  const estimateSize = useCallback(
    (index: number) => {
      const item = flatItems[index];
      if (item.type === 'header') return ROW_HEADER_HEIGHT;
      if (viewMode === 'compact') return ROW_COMPACT_HEIGHT;
      return ROW_CARD_HEIGHT + ROW_CARD_GAP;
    },
    [flatItems, viewMode]
  );

  const rowVirtualizer = useVirtualizer({
    count: flatItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: estimateSize,
    getItemKey: (index) => {
      const item = flatItems[index];
      return item.type === 'header' ? `header-${item.unitCode}` : item.assignment.id;
    },
    overscan: 5,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  if (assignments.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No assignments match your filters.</p>
      </div>
    );
  }

  return (
    <div className="relative" style={{ height: 'min(65vh, 720px)' }}>
      <div ref={parentRef} className="overflow-auto h-full scrollbar-none">
        <div
          style={{
            height: totalSize,
            width: '100%',
            position: 'relative',
          }}
        >
          {virtualItems.map((virtualRow) => {
            const item = flatItems[virtualRow.index];
            if (item.type === 'header') {
              const isOpen = !closedUnits.has(item.unitCode);
              return (
                <button
                  key={virtualRow.key}
                  type="button"
                  data-index={virtualRow.index}
                  onClick={() => toggleUnit(item.unitCode)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: ROW_HEADER_HEIGHT,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-muted/30 border-b border-border font-medium text-foreground text-sm text-left hover:bg-muted/50 transition-colors cursor-pointer"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  {item.unitCode} — {item.count} item{item.count !== 1 ? 's' : ''}
                </button>
              );
            }
            if (viewMode === 'compact') {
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
                    minHeight: rowHeight,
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
            }
            const cardSlotHeight = virtualRow.size ?? ROW_CARD_HEIGHT + ROW_CARD_GAP;
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: cardSlotHeight,
                  transform: `translateY(${virtualRow.start}px)`,
                  boxSizing: 'border-box',
                  paddingBottom: ROW_CARD_GAP,
                }}
              >
                <AssignmentCard
                  assignment={item.assignment}
                  statusClass={getStatusColor(item.assignment.status)}
                  typeClass={getTypeColor(item.assignment.type)}
                  unitCodeDisplay={item.assignment.unitCode ?? getUnitCode(item.assignment.unitId)}
                />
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
