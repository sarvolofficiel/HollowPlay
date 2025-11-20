-- Create lives table
CREATE TABLE public.lives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  viewers_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.lives ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Lives are viewable by everyone"
ON public.lives
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create lives"
ON public.lives
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lives"
ON public.lives
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lives"
ON public.lives
FOR DELETE
USING (auth.uid() = user_id);

-- Create live_messages table for chat
CREATE TABLE public.live_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  live_id UUID NOT NULL REFERENCES public.lives(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.live_messages ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Live messages are viewable by everyone"
ON public.live_messages
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can send messages"
ON public.live_messages
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Enable realtime for live_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_messages;