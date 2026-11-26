'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { PlusCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { createTicketSchema, replySchema, type TicketInput } from '@/lib/validation';

export function NewTicketButton() {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const tv = useTranslations('validation');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const schema = React.useMemo(() => createTicketSchema(), []);
  const form = useForm<TicketInput>({
    resolver: zodResolver(schema),
    defaultValues: { subject: '', message: '' },
  });

  async function onSubmit(values: TicketInput) {
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      toast.success(t('support.submitted'));
      setOpen(false);
      form.reset();
      router.refresh();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(body.error ?? tc('errors.generic'));
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} className="w-fit">
        <PlusCircle className="h-4 w-4" aria-hidden="true" />
        {t('support.newTicket')}
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('support.newTicket')}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div>
            <Label htmlFor="tk-subject" required>
              {t('support.subject')}
            </Label>
            <Input
              id="tk-subject"
              placeholder={t('support.subjectPlaceholder')}
              invalid={!!form.formState.errors.subject}
              {...form.register('subject')}
            />
            {form.formState.errors.subject && (
              <p className="mt-1 text-xs text-destructive">{tv('subjectRequired')}</p>
            )}
          </div>

          <div>
            <Label htmlFor="tk-message" required>
              {t('support.message')}
            </Label>
            <Textarea
              id="tk-message"
              rows={5}
              placeholder={t('support.messagePlaceholder')}
              invalid={!!form.formState.errors.message}
              {...form.register('message')}
            />
            {form.formState.errors.message && (
              <p className="mt-1 text-xs text-destructive">{tv('messageRequired')}</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button type="submit" loading={form.formState.isSubmitting} className="flex-1">
              {t('support.submit')}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {tc('cancel')}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function TicketReplyForm({ ticketId }: { ticketId: string }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [body, setBody] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = replySchema.safeParse({ ticketId, body });
    if (!parsed.success) {
      setError(tc('errors.generic'));
      return;
    }
    setBusy(true);
    const res = await fetch('/api/support/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    setBusy(false);
    if (res.ok) {
      setBody('');
      router.refresh();
    } else {
      toast.error(tc('errors.generic'));
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Textarea
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={t('support.replyPlaceholder')}
        invalid={!!error}
        aria-label={t('support.reply')}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <Button type="submit" loading={busy} className="w-fit" size="sm">
        <Send className="h-4 w-4" aria-hidden="true" />
        {t('support.sendReply')}
      </Button>
    </form>
  );
}
