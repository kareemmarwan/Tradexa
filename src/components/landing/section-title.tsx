import { ScrollReveal } from '@/components/ui/scroll-reveal';

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <ScrollReveal>
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-heading-1 text-foreground">{title}</h2>
        {subtitle && <p className="mt-3 text-body text-muted-foreground">{subtitle}</p>}
      </div>
    </ScrollReveal>
  );
}
