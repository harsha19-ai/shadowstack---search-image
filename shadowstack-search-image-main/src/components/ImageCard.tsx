import { useState } from "react";
import { Download } from "lucide-react";
import { ImageResult } from "@/types/image";
import { Button } from "@/components/ui/button";

interface ImageCardProps {
  image: ImageResult;
  onClick: (image: ImageResult) => void;
}

const ImageCard = ({ image, onClick }: ImageCardProps) => {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div
      className="group relative break-inside-avoid cursor-pointer overflow-hidden rounded-xl glass border border-border/30 hover:border-primary/50 transition-all duration-300 hover:shadow-glow"
      onClick={() => onClick(image)}
    >
      <div className="relative overflow-hidden">
        <img
          src={image.thumbUrl}
          alt={image.alt || "Image"}
          className={`w-full h-auto transition-all duration-500 group-hover:scale-105 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setIsLoaded(true)}
          loading="lazy"
        />
        {!isLoaded && (
          <div className="absolute inset-0 bg-muted animate-pulse" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute bottom-0 left-0 right-0 p-4 space-y-2">
            <div className="flex items-center justify-end gap-2">
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 rounded-lg bg-background/80 hover:bg-primary hover:text-primary-foreground"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const response = await fetch(
                      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/download`,
                      {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ imageUrl: image.downloadUrl }),
                      }
                    );
                    const data = await response.json();
                    const link = document.createElement('a');
                    link.href = data.downloadUrl;
                    link.download = `shadowstock-${image.id}.jpg`;
                    link.click();
                  } catch (error) {
                    console.error("Download failed:", error);
                  }
                }}
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
            {image.author && (
              <p className="text-xs text-muted-foreground truncate">
                by {image.author}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCard;
