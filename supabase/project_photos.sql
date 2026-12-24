-- Project photos. Run once, after schema.sql. The portal shrinks each photo to 960 x 640 before saving.
-- Access follows the rules already on the projects table.
alter table public.projects add column if not exists photo text
  check (photo is null or (length(photo) < 600000 and photo like 'data:image/jpeg;base64,%'));
