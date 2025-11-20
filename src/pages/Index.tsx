import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";

interface Video {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string;
  duration: string | null;
  views: number;
  likes: number;
  channel: string;
  created_at: string;
  user_id: string;
}

interface Profile {
  id: string;
  channel_name: string;
  avatar_url: string | null;
}

const Index = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("video_type", "normal")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      const videoData = data || [];
      setVideos(videoData);

      // Fetch profiles for all unique user_ids
      const userIds = [...new Set(videoData.map(v => v.user_id))];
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

  const filteredVideos = videos.filter((video) =>
    video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    video.channel.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleVideoClick = (video: Video) => {
    setSelectedVideo(video);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHome = () => {
    setSelectedVideo(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header onSearch={setSearchQuery} />
        <main className="container px-4 py-8">
          <div className="text-center text-muted-foreground">Chargement...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header onSearch={setSearchQuery} />
      
      <main className="container px-2 sm:px-4 py-4 sm:py-8">
        {selectedVideo ? (
          <div className="max-w-4xl mx-auto">
            <button
              onClick={handleBackToHome}
              className="mb-4 sm:mb-6 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Retour aux vidéos
            </button>
            <VideoPlayer
              videoId={selectedVideo.id}
              videoUrl={selectedVideo.video_url}
              title={selectedVideo.title}
              channel={profiles[selectedVideo.user_id]?.channel_name || selectedVideo.channel}
              views={selectedVideo.views}
              likes={selectedVideo.likes}
              description={selectedVideo.description || ""}
              avatarUrl={profiles[selectedVideo.user_id]?.avatar_url || undefined}
            />
          </div>
        ) : (
          <>
            <div className="mb-4 sm:mb-8">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">
                <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  Découvre les meilleures vidéos
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {searchQuery
                  ? `${filteredVideos.length} résultat${filteredVideos.length > 1 ? 's' : ''} pour "${searchQuery}"`
                  : "Tendances du moment"}
              </p>
            </div>

            {filteredVideos.length === 0 ? (
              <div className="text-center py-8 sm:py-16">
                <p className="text-muted-foreground text-sm sm:text-lg mb-4">
                  {searchQuery ? `Aucune vidéo trouvée pour "${searchQuery}"` : "Aucune vidéo pour le moment"}
                </p>
                {!searchQuery && (
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Sois le premier à publier !
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                {filteredVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    id={video.id}
                    title={video.title}
                    thumbnail={video.thumbnail_url || "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&h=450&fit=crop"}
                    channel={profiles[video.user_id]?.channel_name || video.channel}
                    views={video.views.toLocaleString()}
                    duration={video.duration || "0:00"}
                    onClick={() => handleVideoClick(video)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
