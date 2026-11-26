import { Star } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export function ReviewStars({ rating, className }: { rating: number; className?: string }) {
  return (
    <div
      className={cn('flex items-center gap-0.5', className)}
      role="img"
      aria-label={`${rating}/5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            'h-4 w-4',
            i <= rating ? 'fill-current text-primary' : 'text-muted-foreground/40'
          )}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
