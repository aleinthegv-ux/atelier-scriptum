import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from 'react';
import { CalendarClock, MapPin, User } from 'lucide-react';

export interface MentionCandidate {
  id: string;
  label: string;
  kind: 'character' | 'place' | 'event';
  detail?: string;
}

export interface MentionListHandle {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

interface MentionListProps {
  items: MentionCandidate[];
  command: (item: { id: string; label: string; kind: string }) => void;
}

const GROUP_LABEL: Record<MentionCandidate['kind'], string> = {
  character: 'Personaggi',
  place: 'Luoghi',
  event: 'Eventi',
};

export const MentionList = forwardRef<MentionListHandle, MentionListProps>(
  ({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    const selectItem = (index: number) => {
      const item = items[index];
      if (item) {
        command({ id: item.id, label: item.label, kind: item.kind });
      }
    };

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }) => {
        if (items.length === 0) return false;
        if (event.key === 'ArrowUp') {
          setSelectedIndex((i) => (i + items.length - 1) % items.length);
          return true;
        }
        if (event.key === 'ArrowDown') {
          setSelectedIndex((i) => (i + 1) % items.length);
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          selectItem(selectedIndex);
          return true;
        }
        return false;
      },
    }));

    if (items.length === 0) {
      return (
        <div className="glass rounded-xl px-3 py-2 text-xs text-ink-2 w-64">
          Nessun personaggio, luogo o evento trovato.
        </div>
      );
    }

    return (
      <div className="glass rounded-xl p-1.5 w-72 max-h-72 overflow-y-auto shadow-lg">
        {items.map((item, index) => {
          const prevKind = index > 0 ? items[index - 1].kind : null;
          const showGroup = item.kind !== prevKind;
          const active = index === selectedIndex;
          const Icon =
            item.kind === 'character'
              ? User
              : item.kind === 'place'
                ? MapPin
                : CalendarClock;
          const iconCls =
            item.kind === 'character'
              ? 'text-accent-ink'
              : item.kind === 'place'
                ? 'text-sage'
                : 'text-brass';

          return (
            <React.Fragment key={`${item.kind}-${item.id}`}>
              {showGroup && (
                <div className="px-2 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-2">
                  {GROUP_LABEL[item.kind]}
                </div>
              )}
              <button
                type="button"
                onMouseEnter={() => setSelectedIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectItem(index);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  active ? 'bg-accent/15 text-ink' : 'text-ink hover:bg-surface/70'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${iconCls}`} />
                  <span className="font-medium truncate">{item.label}</span>
                </span>
                {item.detail && (
                  <span className="text-[11px] text-ink-2 truncate max-w-[100px]">
                    {item.detail}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    );
  }
);
MentionList.displayName = 'MentionList';
