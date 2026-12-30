import { BookOpen, TrendingUp, User } from 'lucide-react';
import type { BottomTab } from '../types';

interface BottomNavProps {
  activeTab: BottomTab;
  onSelect: (tab: BottomTab) => void;
}

const ITEMS: { id: BottomTab; label: string; Icon: typeof BookOpen }[] = [
  { id: 'books', label: '教材一覧', Icon: BookOpen },
  { id: 'stats', label: '学習データ', Icon: TrendingUp },
  { id: 'mypage', label: 'マイページ', Icon: User },
];

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-100 pb-safe"
    >
      <div className="max-w-4xl mx-auto grid grid-cols-3 h-[62px]">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                isActive ? 'text-[#FF7A00]' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 2} />
              <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
