'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { Trash2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';

export function ServiceRowActions({
  serviceId,
  title,
  isActive,
}: {
  serviceId: string;
  title?: string;
  isActive: boolean;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const te = useTranslations('errors');
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [toggling, setToggling] = React.useState(false);

  async function toggleActive() {
    setToggling(true);
    try {
      const res = await fetch('/api/admin/services', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serviceId, isActive: !isActive }),
      });
      if (!res.ok) {
        toast.error(te('generic'));
        return;
      }
      toast.success(!isActive ? t('serviceForm.activated') : t('serviceForm.deactivated'));
      router.refresh();
    } catch {
      toast.error(te('generic'));
    } finally {
      setToggling(false);
    }
  }

  async function handleDelete() {
    const res = await fetch('/api/admin/services', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: serviceId }),
    });
    if (!res.ok) {
      toast.error(te('generic'));
      return;
    }
    toast.success(t('serviceForm.deleted'));
    router.refresh();
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <Button
          size="sm"
          variant="ghost"
          loading={toggling}
          onClick={toggleActive}
          aria-label={isActive ? t('deactivate') : t('activate')}
        >
          {isActive ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setDeleteOpen(true)}
          aria-label={t('serviceForm.deleteService')}
        >
          <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
        </Button>
      </div>
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={t('serviceForm.deleteService')}
        description={title ? `${t('serviceForm.deleteConfirm')} (${title})` : t('serviceForm.deleteConfirm')}
        confirmLabel={tc('delete')}
        cancelLabel={tc('cancel')}
        destructive
      />
    </>
  );
}
