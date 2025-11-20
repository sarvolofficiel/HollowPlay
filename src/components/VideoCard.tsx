import { Card } from "@/components/ui/card";
import { Play } from "lucide-react";

interface VideoCardProps {
  id: string;
  title: string;
  thumbnail: string;
  channel: string;
  views: string;
  duration: string;
  onClick: () => void;
}

const VideoCard = ({ title, thumbnail, channel, views, duration, onClick }: VideoCardProps) => {
  return (
    <Card 
      className="group overflow-hidden border-border bg-card hover:border-primary/50 transition-all duration-300 cursor-pointer hover:shadow-glow"
      onClick={onClick}
    >
      <div className="relative aspect-video overflow-hidden bg-muted">
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/0 group-hover:bg-primary flex items-center justify-center transition-all duration-300 scale-75 group-hover:scale-100">
            <Play className="w-6 h-6 text-primary-foreground fill-current opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
        <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/80 text-xs text-white font-semibold">
          {duration}
        </div>
      </div>
      
      <div className="p-2 sm:p-3 md:p-4">
        <h3 className="font-semibold text-sm sm:text-base text-foreground line-clamp-2 mb-1 sm:mb-2 group-hover:text-primary transition-colors">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">{channel}</p>
        <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">{views} vues</p>
      </div>
    </Card>
  );
};

export default VideoCard;
