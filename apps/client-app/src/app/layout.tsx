import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Innogram',
    template: '%s · Innogram',
  },
  description: 'Share moments, follow creators, and connect in real time on Innogram.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface-muted font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
