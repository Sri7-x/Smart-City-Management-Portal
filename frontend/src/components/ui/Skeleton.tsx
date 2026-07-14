import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'rect' }) => {
  const baseClass = 'animate-pulse bg-slate-200 dark:bg-slate-800';
  const variantClass = 
    variant === 'circle' ? 'rounded-full' :
    variant === 'text' ? 'rounded h-3 w-full my-1.5' :
    'rounded-lg';

  return (
    <div 
      className={`${baseClass} ${variantClass} ${className}`} 
      aria-hidden="true"
    />
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex justify-between items-center">
        <Skeleton variant="circle" className="w-10 h-10" />
        <Skeleton className="w-16 h-5" />
      </div>
      <div className="space-y-2">
        <Skeleton variant="text" className="w-3/4" />
        <Skeleton variant="text" className="w-1/2" />
      </div>
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
        <Skeleton className="w-20 h-4" />
        <Skeleton className="w-16 h-4" />
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="w-full space-y-3">
      <div className="flex space-x-4 p-4 border-b border-slate-200 dark:border-slate-800">
        <Skeleton className="flex-1 h-5" />
        <Skeleton className="flex-1 h-5" />
        <Skeleton className="flex-1 h-5" />
        <Skeleton className="flex-1 h-5" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex space-x-4 p-4 border-b border-slate-100 dark:border-slate-850">
          <Skeleton className="flex-1 h-4" />
          <Skeleton className="flex-1 h-4" />
          <Skeleton className="flex-1 h-4" />
          <Skeleton className="flex-1 h-4" />
        </div>
      ))}
    </div>
  );
};
