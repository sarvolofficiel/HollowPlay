import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ShortVideoPlayer from "@/components/ShortVideoPlayer";

interface Video {
  id: string;
  title: string;
  video_url: string;
  likes: number;
  channel: string;
  user_id: string;
}

interface Profile {
  id: string;
  channel_name: string;
  avatar_url: string | null;
}

const Hollowvue = () => {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Video[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [loading, setLoading] = useState(true);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollPosition = container.scrollTop;
      const videoHeight = window.innerHeight;
      const newIndex = Math.round(scrollPosition / videoHeight);
      setActiveVideoIndex(newIndex);
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const fetchVideos = async () => {
    try {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("video_type", "short")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const videoData = data || [];
      setVideos(videoData);

      const userIds = [...new Set(videoData.map((v) => v.user_id))];
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("*")
          .in("id", userIds);

        if (profilesData) {
          const profilesMap = profilesData.reduce((acc, profile) => {
            acc[profile.id] = profile;
            return acc;
          }, {} as Record<string, Profile>);
          setProfiles(profilesMap);
        }
      }
    } catch (error) {
      console.error("Error fetching videos:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground text-lg">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-50 p-4 safe-top bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <button
            onClick={() => navigate("/")}
            className="w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl sm:text-2xl font-bold">
            <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              Hollowvue
            </span>
          </h1>
          <div className="w-10" /> {/* Spacer pour centrer */}
        </div>
      </div>

      {/* Videos Container */}
      <div
        ref={containerRef}
        className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {videos.length === 0 ? (
          <div className="h-screen flex items-center justify-center text-muted-foreground">
            Aucune vidéo disponible pour le moment
          </div>
        ) : (
          videos.map((video) => (
            <ShortVideoPlayer
              key={video.id}
              videoId={video.id}
              videoUrl={video.video_url}
              title={video.title}
              channel={profiles[video.user_id]?.channel_name || video.channel}
              likes={video.likes}
              avatarUrl={profiles[video.user_id]?.avatar_url || undefined}
            />
          ))
        )}
      </div>

      {/* Scrollbar hide */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .safe-top {
          padding-top: env(safe-area-inset-top);
        }
      `}</style>
    </div>
  );
};

export default Hollowvue;
