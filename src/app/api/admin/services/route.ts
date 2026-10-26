import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { guardAdminApi } from '@/lib/auth/admin-guard';
import { createAdminSchemas } from '@/lib/validation';

export const dynamic = 'force-dynamic';

const t = (key: string) => key;
const schemas = createAdminSchemas(t);

export async function POST(request: NextRequest) {
  const guard = await guardAdminApi(request, 'service');
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = schemas.serviceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', issues: parsed.error.issues }, { status: 400 });
  }
  const input = parsed.data;

  const admin = createAdminClient();

  const { data: service, error } = await admin
    .from('services')
    .insert({
      slug: input.slug,
      category_id: input.categoryId ?? null,
      title_ar: input.titleAr,
      title_en: input.titleEn,
      short_desc_ar: input.shortDescAr ?? null,
      short_desc_en: input.shortDescEn ?? null,
      description_ar: input.descriptionAr ?? null,
      description_en: input.descriptionEn ?? null,
      price: input.price,
      currency: input.currency,
      price_type: input.priceType,
      delivery_days: input.deliveryDays,
      revisions: input.revisions,
      features_ar: input.featuresAr as unknown as never,
      features_en: input.featuresEn as unknown as never,
      requirements_ar: input.requirementsAr as unknown as never,
      requirements_en: input.requirementsEn as unknown as never,
      faqs: input.faqs as unknown as never,
      cover_image_url: input.coverImageUrl ?? null,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      sort_order: input.sortOrder,
    })
    .select('id')
    .single();

  if (error || !service) {
    console.error('[admin/services] insert failed', error);
    return NextResponse.json({ error: 'db_error' }, { status: 500 });
  }

  const activeAddons = input.addons.filter((a) => !a.deleted);
  if (activeAddons.length > 0) {
    await admin.from('service_addons').insert(
      activeAddons.map((addon) => ({
        service_id: service.id,
        title_ar: addon.titleAr,
        title_en: addon.titleEn,
        price: addon.price,
        extra_days: addon.extraDays,
        is_active: addon.isActive,
      }))
    );
  }

  return NextResponse.json({ id: service.id });
}

const toggleSchema = z
  .object({
    id: z.string().uuid(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((data) => data.isActive !== undefined || data.isFeatured !== undefined, {
    message: 'nothing_to_toggle',
  });

export async function PUT(request: NextRequest) {
  const guard = await guardAdminApi(request, 'service');
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', issues: parsed.error.issues }, { status: 400 });
  }

  const patch: Record<string, boolean> = {};
  if (parsed.data.isActive !== undefined) patch.is_active = parsed.data.isActive;
  if (parsed.data.isFeatured !== undefined) patch.is_featured = parsed.data.isFeatured;

  const admin = createAdminClient();
  const { error } = await admin.from('services').update(patch).eq('id', parsed.data.id);

  if (error) {
    console.error('[admin/services] toggle failed', error);
    return NextResponse.json({ error: 'db_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const guard = await guardAdminApi(request, 'service');
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = z.object({ id: z.string().uuid() }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', issues: parsed.error.issues }, { status: 400 });
  }

  const admin = createAdminClient();

  // Remove add-ons explicitly (they also cascade, but stay safe) then the service.
  await admin.from('service_addons').delete().eq('service_id', parsed.data.id);
  const { error } = await admin.from('services').delete().eq('id', parsed.data.id);

  if (error) {
    console.error('[admin/services] delete failed', error);
    return NextResponse.json({ error: 'db_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest) {
  const guard = await guardAdminApi(request, 'service');
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = schemas.serviceSchema.extend({ id: z.string().uuid() }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', issues: parsed.error.issues }, { status: 400 });
  }
  const input = parsed.data;

  const admin = createAdminClient();

  const { error } = await admin
    .from('services')
    .update({
      slug: input.slug,
      category_id: input.categoryId ?? null,
      title_ar: input.titleAr,
      title_en: input.titleEn,
      short_desc_ar: input.shortDescAr ?? null,
      short_desc_en: input.shortDescEn ?? null,
      description_ar: input.descriptionAr ?? null,
      description_en: input.descriptionEn ?? null,
      price: input.price,
      currency: input.currency,
      price_type: input.priceType,
      delivery_days: input.deliveryDays,
      revisions: input.revisions,
      features_ar: input.featuresAr as unknown as never,
      features_en: input.featuresEn as unknown as never,
      requirements_ar: input.requirementsAr as unknown as never,
      requirements_en: input.requirementsEn as unknown as never,
      faqs: input.faqs as unknown as never,
      cover_image_url: input.coverImageUrl ?? null,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      sort_order: input.sortOrder,
    })
    .eq('id', input.id);

  if (error) {
    console.error('[admin/services] update failed', error);
    return NextResponse.json({ error: 'db_error' }, { status: 500 });
  }

  // Sync add-ons: update existing, insert new, delete removed.
  const existingAddons = input.addons.filter((a) => a.id && !a.deleted);
  const newAddons = input.addons.filter((a) => !a.id && !a.deleted);
  const deletedIds = input.addons.filter((a) => a.id && a.deleted).map((a) => a.id!);

  if (existingAddons.length > 0) {
    for (const addon of existingAddons) {
      await admin
        .from('service_addons')
        .update({
          title_ar: addon.titleAr,
          title_en: addon.titleEn,
          price: addon.price,
          extra_days: addon.extraDays,
          is_active: addon.isActive,
        })
        .eq('id', addon.id!)
        .eq('service_id', input.id);
    }
  }

  if (newAddons.length > 0) {
    await admin.from('service_addons').insert(
      newAddons.map((addon) => ({
        service_id: input.id,
        title_ar: addon.titleAr,
        title_en: addon.titleEn,
        price: addon.price,
        extra_days: addon.extraDays,
        is_active: addon.isActive,
      }))
    );
  }

  if (deletedIds.length > 0) {
    await admin.from('service_addons').delete().in('id', deletedIds);
  }

  // The form removes add-ons from the payload without flagging them as deleted,
  // so also drop any DB rows belonging to this service that are no longer present.
  const keptIds = new Set(existingAddons.map((a) => a.id!));
  const { data: currentAddons } = await admin
    .from('service_addons')
    .select('id')
    .eq('service_id', input.id);
  const staleIds = (currentAddons ?? [])
    .map((row) => row.id as string)
    .filter((id) => !keptIds.has(id));

  if (staleIds.length > 0) {
    await admin.from('service_addons').delete().in('id', staleIds);
  }

  return NextResponse.json({ ok: true });
}
