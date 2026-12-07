'use client';

import { memo } from 'react';
import type { ListAssignment } from '@/lib/assignments';
import { getStatusColor, getTypeColor, safeExternalUrl } from '@/lib/assignments';
import UIButton from '@/components/UIButton';

interface AssignmentRowProps {
  assignment: ListAssignment;
}

function AssignmentRowInner({ assignment }: AssignmentRowProps) {
  const statusClass = getStatusColor(assignment.status);
  const typeClass = getTypeColor(assignment.type);
  const url = safeExternalUrl(assignment.url);

  return (
    <div className="flex items-center gap-3 md:gap-4 py-2 px-3 md:px-4 h-full min-h-0 rounded-lg border border-border bg-card/50 hover:bg-card/70 transition-colors text-left">
      <div className="w-16 md:w-24 shrink-0 truncate text-sm font-medium text-muted-foreground" title={assignment.unitCode}>
        {assignment.unitCode}
      </div>
      <div className="flex-1 min-w-0">
        <span className="font-medium text-foreground truncate block">{assignment.title}</span>
        <span className="md:hidden text-xs text-muted-foreground truncate block">{assignment.dueLabel}</span>
      </div>
      <div className="hidden md:block shrink-0">
        <span className={`text-xs font-medium ${typeClass}`}>{assignment.type.toUpperCase()}</span>
      </div>
      <div className="hidden md:block w-44 shrink-0 whitespace-nowrap text-sm text-muted-foreground">{assignment.dueLabel}</div>
      <div className="hidden md:block shrink-0">
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusClass}`}>
          {assignment.statusLabel}
        </span>
      </div>
      <div className="hidden md:block w-16 shrink-0 text-sm text-muted-foreground text-right">{assignment.gradeLabel}</div>
      <div className="w-16 shrink-0 flex justify-end">
        {url && (
          <UIButton variant="secondary" className="text-xs px-2 py-1" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`View ${assignment.title} in Canvas`}>
              View
            </a>
          </UIButton>
        )}
      </div>
    </div>
  );
}

export const AssignmentRow = memo(AssignmentRowInner);
