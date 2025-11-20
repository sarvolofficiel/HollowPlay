import { useEffect, useRef, useState } from "react";
import { createFFmpeg } from "@ffmpeg/ffmpeg";
import { Button } from "@/components/ui/button";

interface VideoEditorProps {
  file: File;
  videoType: 'normal' | 'short';
  onConfirm: (editedFile: File) => void;
}

export default function VideoEditor({ file, videoType, onConfirm }: VideoEditorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ffmpeg, setFfmpeg] = useState<any>(null);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Polyfill fetchFile pour la nouvelle version
  const fetchFilePolyfill = async (file: File) => {
    return new Uint8Array(await file.arrayBuffer());
  };

  useEffect(() => {
    const loadFFmpeg = async () => {
      const ff = createFFmpeg({ log: true });
      await ff.load();
      setFfmpeg(ff);
    };
    loadFFmpeg();
  }, []);

  const handleConfirm = async () => {
    if (!ffmpeg) return;
    setLoading(true);

    try {
      const inputName = "input.mp4";
      const outputName = "output.mp4";

      ffmpeg.FS("writeFile", inputName, await fetchFilePolyfill(file));

      const args = [
        "-i", inputName,
        "-ss", String(startTime),
        ...(endTime > 0 ? ["-to", String(endTime)] : []),
        ...(videoType === "short"
          ? ["-vf", "scale=720:1280,setsar=1"] // vertical 9:16
          : ["-vf", "scale=1280:720,setsar=1"]), // horizontal 16:9
        "-c:v", "libx264",
        "-c:a", "aac",
        "-b:v", "1M",
        "-b:a", "128k",
        outputName
      ];

      await ffmpeg.run(...args);
      const data = ffmpeg.FS("readFile", outputName);
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      const editedFile = new File([blob], `edited_${file.name}`, { type: "video/mp4" });

      const preview = URL.createObjectURL(editedFile);
      setPreviewUrl(preview);
      onConfirm(editedFile);
    } catch (err) {
      console.error("Erreur FFmpeg:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-muted/40 p-4 rounded-lg mb-4">
      <h3 className="text-lg font-semibold mb-2">
        Éditeur {videoType === "short" ? "HollowVue (vertical 9:16)" : "Normal (horizontal 16:9)"}
      </h3>

      <video
        ref={videoRef}
        src={previewUrl || URL.createObjectURL(file)}
        controls
        className={`w-full rounded-lg ${videoType === "short" ? "aspect-[9/16]" : "aspect-video"}`}
      />

      <div className="flex flex-wrap gap-2 mt-3 items-center">
        <input
          type="number"
          placeholder="Début (sec)"
          className="border px-2 py-1 rounded w-24"
          value={startTime}
          onChange={(e) => setStartTime(Number(e.target.value))}
        />
        <input
          type="number"
          placeholder="Fin (sec)"
          className="border px-2 py-1 rounded w-24"
          value={endTime}
          onChange={(e) => setEndTime(Number(e.target.value))}
        />
        <Button onClick={handleConfirm} disabled={loading || !ffmpeg}>
          {loading ? "Traitement..." : "Rogner / Convertir"}
        </Button>
      </div>

      {previewUrl && (
        <p className="text-sm text-muted-foreground mt-2">
          ✅ Aperçu généré — prêt pour la publication
        </p>
      )}
    </div>
  );
}
