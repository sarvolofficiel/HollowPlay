import { Card } from "@/components/ui/card";
import { ThumbsUp, Share2, Eye, Play, Pause, Volume2, VolumeX, Maximize, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import Comments from "@/components/Comments";
import { useRef, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface VideoPlayerProps {
  videoId: string;
  videoUrl: string;
  title: string;
  channel: string;
  views: number;
  likes: number;
  description: string;
  avatarUrl?: string;
}

const VideoPlayer = ({ videoId, videoUrl, title, channel, views, likes, description, avatarUrl }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(likes);
  const [viewRecorded, setViewRecorded] = useState(false);

  const { toast } = useToast();

  // Lecture / pause
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) document.exitFullscreen();
      else videoRef.current.requestFullscreen();
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = pos * duration;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // ─── Effets ────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.addEventListener("timeupdate", handleTimeUpdate);
      video.addEventListener("loadedmetadata", handleLoadedMetadata);
      return () => {
        video.removeEventListener("timeupdate", handleTimeUpdate);
        video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      };
    }
  }, []);

  useEffect(() => {
    checkIfLiked();
    recordView();
  }, [videoId]);

  // ─── Supabase helpers ─────────────────────────────────────────────
  const checkIfLiked = async () => {
    try {
      const sessionResult = await supabase.auth.getSession();
      const user = sessionResult?.data?.session?.user;
      if (!user) return;

      const { data } = await supabase
        .from("video_likes")
        .select("id")
        .eq("video_id", videoId)
        .eq("user_id", user.id)
        .maybeSingle();

      setHasLiked(!!data);
    } catch (err) {
      console.error("Erreur checkIfLiked:", err);
    }
  };

  const recordView = async () => {
    if (viewRecorded) return;

    try {
      const sessionResult = await supabase.auth.getSession();
      const user = sessionResult?.data?.session?.user;

      await supabase.from("video_views").insert({
        video_id: videoId,
        user_id: user?.id || null,
      });

      setViewRecorded(true);
    } catch (err) {
      console.error("Erreur recordView:", err);
    }
  };

  const handleLike = async () => {
    try {
      const sessionResult = await supabase.auth.getSession();
      const user = sessionResult?.data?.session?.user;

      if (!user) {
        toast({
          title: "Connexion requise",
          description: "Vous devez être connecté pour aimer une vidéo",
          variant: "destructive",
        });
        return;
      }

      if (hasLiked) {
        await supabase.from("video_likes").delete()
          .eq("video_id", videoId)
          .eq("user_id", user.id);

        setHasLiked(false);
        setLikesCount(prev => prev - 1);
      } else {
        await supabase.from("video_likes").insert({
          video_id: videoId,
          user_id: user.id,
        });

        setHasLiked(true);
        setLikesCount(prev => prev + 1);
      }
    } catch (err) {
      console.error("Erreur handleLike:", err);
      toast({
        title: "Erreur",
        description: "Impossible d'aimer cette vidéo",
        variant: "destructive",
      });
    }
  };

  // ─── JSX ──────────────────────────────────────────────────────────
  return (
    <div className="space-y-3 sm:space-y-4">
      <Card className="overflow-hidden border-border bg-card group relative">
        <div className="aspect-video bg-black relative">
          <video
            ref={videoRef}
            className="w-full h-full"
            src={videoUrl}
            onClick={togglePlay}
            muted={isMuted}
          >
            Votre navigateur ne supporte pas la lecture vidéo.
          </video>

          {/* Contrôles */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 sm:p-4 opacity-0 group-hover:opacity-100 transition-opacity">
            {/* Progress bar */}
            <div className="w-full h-1 bg-white/30 rounded-full mb-2 sm:mb-3 cursor-pointer" onClick={handleProgressClick}>
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(currentTime / duration) * 100}%` }} />
            </div>

            {/* Boutons */}
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2 sm:gap-3">
                <button onClick={togglePlay} className="hover:text-primary transition-colors">
                  {isPlaying ? <Pause className="w-5 h-5 sm:w-6 sm:h-6" /> : <Play className="w-5 h-5 sm:w-6 sm:h-6" />}
                </button>

                <button onClick={toggleMute} className="hover:text-primary transition-colors">
                  {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                </button>

                <span className="text-xs sm:text-sm">{formatTime(currentTime)} / {formatTime(duration)}</span>
              </div>

              <button onClick={toggleFullscreen} className="hover:text-primary transition-colors">
                <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-3 sm:space-y-4">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">{title}</h1>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <Avatar className="h-10 w-10 sm:h-12 sm:w-12 shrink-0">
              <AvatarImage src={avatarUrl || undefined} />
              <AvatarFallback>
                <User className="h-5 w-5 sm:h-6 sm:w-6" />
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1 min-w-0 flex-1">
              <p className="font-semibold text-sm sm:text-base text-foreground truncate">{channel}</p>
              <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                  {views.toLocaleString()} vues
                </span>
                <span className="flex items-center gap-1">
                  <ThumbsUp className="w-3 h-3 sm:w-4 sm:h-4" />
                  {likesCount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <Button 
              variant={hasLiked ? "default" : "outline"} 
              size="sm" 
              className="gap-1 sm:gap-2 text-xs sm:text-sm flex-1 sm:flex-none" 
              onClick={handleLike}
            >
              <ThumbsUp className="w-3 h-3 sm:w-4 sm:h-4" />
              {hasLiked ? "J'aime" : "J'aime"}
            </Button>
          </div>
        </div>

        <Card className="p-3 sm:p-4 bg-muted/50 border-border">
          <p className="text-xs sm:text-sm text-foreground whitespace-pre-wrap">{description}</p>
        </Card>

        <Card className="p-4 sm:p-6 bg-card border-border">
          <Comments videoId={videoId} />
        </Card>
      </div>
    </div>
  );
};

export default VideoPlayer;
