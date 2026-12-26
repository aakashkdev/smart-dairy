import React from 'react';

export function SkeletonBox({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <SkeletonBox className="h-36 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SkeletonBox className="h-28 rounded-2xl" />
        <SkeletonBox className="h-28 rounded-2xl" />
        <SkeletonBox className="h-28 rounded-2xl" />
        <SkeletonBox className="h-28 rounded-2xl" />
      </div>
      <SkeletonBox className="h-56 w-full rounded-2xl" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="p-4 space-y-3" aria-busy="true" aria-label="Loading table">
      <SkeletonBox className="h-10 w-full rounded-xl" />
      {Array.from({ length: rows }).map((_, idx) => (
        <SkeletonBox key={idx} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}
