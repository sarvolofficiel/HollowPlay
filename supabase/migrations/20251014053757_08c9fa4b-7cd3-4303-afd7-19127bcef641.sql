-- Add video_type column to distinguish between normal and short videos
ALTER TABLE videos 
ADD COLUMN video_type text NOT NULL DEFAULT 'normal' CHECK (video_type IN ('normal', 'short'));

-- Add index for better query performance
CREATE INDEX idx_videos_type ON videos(video_type);