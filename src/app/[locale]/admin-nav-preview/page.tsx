'use client';

/* TEMPORARY preview route for verifying the admin mobile drawer — DELETE after use. */

import * as React from 'react';
import { AdminMobileNav } from '@/components/admin/admin-mobile-nav';

export default function AdminNavPreviewPage() {
  return (
    <div className="min-h-screen bg-[#04080f]">
      <AdminMobileNav email="admin@nexora.ai" fullName="أحمد الإداري" />
      <div className="container space-y-4 py-10">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="h-20 rounded-2xl border border-border/50 bg-card" />
        ))}
      </div>
    </div>
  );
}
