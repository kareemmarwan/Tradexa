-- ============================================================
-- 0007 — Default data (production-safe)
--  * Instruments: gold, silver + a few index CFDs (informational only;
--    contract specs vary per broker and are NOT used for estimation).
--  * site_settings: contact keys (blank until admin fills them).
--  * Plans are NOT seeded: fees/terms must be entered by the admin.
--    The landing page shows a "contact us" fallback while no plan
--    is active, instead of inventing numbers.
-- ============================================================

insert into public.instruments (symbol, name_ar, name_en, category, is_active)
values
  ('XAUUSD', 'الذهب / الدولار', 'Gold / US Dollar', 'metal', true),
  ('XAGUSD', 'الفضة / الدولار', 'Silver / US Dollar', 'metal', true),
  ('XAU',    'الذهب (سبوت)',    'Gold Spot', 'metal', true),
  ('XAG',    'الفضة (سبوت)',    'Silver Spot', 'metal', true)
on conflict (symbol) do nothing;

insert into public.site_settings (key, value_ar, value_en) values
  ('contact_email', '', ''),
  ('contact_phone', '', ''),
  ('contact_whatsapp', '', ''),
  ('footer_description', '', ''),
  ('brand_name', 'Tradexa', 'Tradexa')
on conflict (key) do nothing;

-- Remove legacy NEXORA-flavored defaults from older migration seeds so the
-- new platform does not display them (rows stay if already customized).
update public.site_settings
set value_ar = '', value_en = ''
where key = 'site_name' and value_ar = 'NEXORA';
