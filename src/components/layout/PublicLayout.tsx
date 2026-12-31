import { Outlet } from 'react-router-dom';

export const PublicLayout = () => (
  <div className="flex min-h-dvh flex-col bg-canvas">
    <main className="flex flex-1 flex-col"><Outlet /></main>
  </div>
);
