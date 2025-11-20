import { useRef, useState, useEffect } from "react";
import { ThumbsUp, MessageCircle, Volume2, VolumeX, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import Comments from "@/components/Comments";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ShortVideoPlayerProps {
  videoId: string;
  videoUrl: string;
  title: string;
  channel: string;
  likes: number;
  avatarUrl?: string;
}

const ShortVideoPlayer = ({
  videoId,
  videoUrl,
  title,
  channel,
  likes,
  avatarUrl,
}: ShortVideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(likes);
  const [viewRecorded, setViewRecorded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const { toast } = useToast();

  // Vérifie si la vidéo est likée et enregistre la vue
  useEffect(() => {
    checkIfLiked();
    recordView();
  }, [videoId]);

  // IntersectionObserver pour auto-play/pause
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.6 } // 60% visible
    );

    observer.observe(video);

    return () => {
      observer.disconnect();
    };
  }, []);

  const checkIfLiked = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("video_likes")
      .select("id")
      .eq("video_id", videoId)
      .eq("user_id", user.id)
      .maybeSingle();

    setHasLiked(!!data);
  };

  const recordView = async () => {
    if (viewRecorded) return;

    const { data: { user } } = await supabase.auth.getUser();

    await supabase
      .from("video_views")
      .insert({
        video_id: videoId,
        user_id: user?.id || null,
      })
      .then(() => setViewRecorded(true));
  };

  const handleLike = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast({
        title: "Connexion requise",
        description: "Vous devez être connecté pour aimer une vidéo",
        variant: "destructive",
      });
      return;
    }

    try {
      if (hasLiked) {
        await supabase
          .from("video_likes")
          .delete()
          .eq("video_id", videoId)
          .eq("user_id", user.id);

        setHasLiked(false);
        setLikesCount(prev => prev - 1);
      } else {
        await supabase
          .from("video_likes")
          .insert({
            video_id: videoId,
            user_id: user.id,
          });

        setHasLiked(true);
        setLikesCount(prev => prev + 1);
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible d'aimer cette vidéo",
        variant: "destructive",
      });
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="relative h-screen w-full max-w-[800px] mx-auto bg-black snap-start snap-always">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        src={videoUrl}
        loop
        playsInline
        muted={isMuted ? true : false}
      />

      {/* Bouton Mute */}
      <button
        onClick={toggleMute}
        className="absolute top-4 right-4 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white hover:bg-black/70 transition-colors z-10"
      >
        {isMuted ? <VolumeX className="w-5 h-5 sm:w-6 sm:h-6" /> : <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" />}
      </button>

      {/* Overlay Info */}
      <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 md:p-6 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
        <div className="flex items-end gap-2 sm:gap-3 md:gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Avatar className="h-9 w-9 sm:h-10 sm:w-10 md:h-12 md:w-12 border-2 border-white shrink-0">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback>
                  <User className="h-4 w-4 sm:h-5 sm:w-5" />
                </AvatarFallback>
              </Avatar>
              <span className="font-semibold text-white text-sm sm:text-base truncate">{channel}</span>
            </div>
            <p className="text-white text-xs sm:text-sm line-clamp-2">{title}</p>
          </div>

          {/* Boutons Action */}
          <div className="flex flex-col gap-3 sm:gap-4 items-center shrink-0">
            <button
              onClick={handleLike}
              className="flex flex-col items-center gap-1 transition-transform hover:scale-110"
            >
              <div className={`w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center ${
                hasLiked ? 'bg-primary' : 'bg-white/20 backdrop-blur'
              }`}>
                <ThumbsUp className={`w-5 h-5 sm:w-6 sm:h-6 ${hasLiked ? 'text-white fill-white' : 'text-white'}`} />
              </div>
              <span className="text-white text-xs font-semibold">
                {likesCount > 0 ? likesCount.toLocaleString() : ''}
              </span>
            </button>

            <Sheet open={showComments} onOpenChange={setShowComments}>
              <SheetTrigger asChild>
                <button className="flex flex-col items-center gap-1 transition-transform hover:scale-110">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[70vh] sm:h-[80vh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="text-base sm:text-lg">Commentaires</SheetTitle>
                </SheetHeader>
                <div className="mt-4 sm:mt-6">
                  <Comments videoId={videoId} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShortVideoPlayer;
