import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LogiFlow Enterprise TMS — Admin & Dispatch Panel',
  description: 'Enterprise Transportation Management & Fleet Dispatch System',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
