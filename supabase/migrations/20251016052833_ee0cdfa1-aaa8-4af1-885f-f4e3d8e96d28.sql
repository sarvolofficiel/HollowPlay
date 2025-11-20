-- Add length constraints to prevent excessively long inputs
ALTER TABLE videos 
  ADD CONSTRAINT title_length_check CHECK (char_length(title) <= 200),
  ADD CONSTRAINT description_length_check CHECK (char_length(description) <= 5000),
  ADD CONSTRAINT channel_length_check CHECK (char_length(channel) <= 100);

ALTER TABLE comments
  ADD CONSTRAINT content_length_check CHECK (char_length(content) <= 2000);

ALTER TABLE profiles
  ADD CONSTRAINT channel_name_length_check CHECK (char_length(channel_name) <= 100);

-- Add file size limits to storage buckets (100MB for videos, 5MB for thumbnails/avatars)
UPDATE storage.buckets 
SET file_size_limit = 104857600 
WHERE id = 'videos';

UPDATE storage.buckets 
SET file_size_limit = 5242880 
WHERE id IN ('thumbnails', 'avatars');