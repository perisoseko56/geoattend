import React from 'react';
import { BottomNav } from './BottomNav';
interface LayoutProps {
  children: ReactNode;
  showNav?: boolean;
}
export function Layout({ children, showNav = true }: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-200">
      <div className="max-w-md mx-auto bg-background min-h-screen relative">
        <main className={showNav ? 'pb-20' : ''}>{children}</main>
        {showNav && <BottomNav />}
      </div>
    </div>);

}