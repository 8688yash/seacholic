-- Private customer artwork. Uploads and signed admin previews use the server service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-artwork', 'studio-artwork', false, 4194304, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['image/png','image/jpeg','image/webp'];
