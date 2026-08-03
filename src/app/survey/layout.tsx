import React from 'react';
import '../(frontend)/globals.css'

export default function SurveyLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}