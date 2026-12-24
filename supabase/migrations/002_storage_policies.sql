-- ============================================================================
-- Migration 002: Private Prescription Storage Bucket & Strict Access Policies
-- NEVER store prescriptions in GitHub or public buckets.
-- Access only via short-lived signed URLs issued by server / authenticated owner.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prescriptions',
  'prescriptions',
  false, -- STRICTLY PRIVATE
  10485760, -- 10 MB max
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Authenticated customers may upload ONLY inside their own folder: <auth.uid()>/<order_id>/<file>
create policy "Customer upload own prescription file"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Customer read own prescription file"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'prescriptions'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin_verified()
    )
  );

-- No delete/overwrite of clinical prescription records by customers
create policy "Admin delete expired prescription files only"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'prescriptions'
    and public.is_admin_verified()
  );
