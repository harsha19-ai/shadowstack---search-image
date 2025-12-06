import { Download, X } from "lucide-react";
import { ImageResult } from "@/types/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface ImageModalProps {
  image: ImageResult | null;
  onClose: () => void;
}

const ImageModal = ({ image, onClose }: ImageModalProps) => {
  if (!image) return null;

  const handleDownload = async () => {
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
  };

  return (
    <Dialog open={!!image} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-auto glass border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="text-2xl">Image Details</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <X className="h-5 w-5" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-xl">
            <img
              src={image.fullUrl}
              alt={image.alt || "Full size image"}
              className="w-full h-auto"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                {image.author && (
                  <p className="text-sm text-muted-foreground">
                    by {image.author}
                  </p>
                )}
              </div>

              <Button
                size="lg"
                onClick={handleDownload}
                className="bg-gradient-primary hover:opacity-90 transition-opacity"
              >
                <Download className="mr-2 h-5 w-5" />
                Download 1080p
              </Button>
            </div>

            <Separator className="bg-border/50" />

            <div className="text-sm">
              <p className="text-muted-foreground">Dimensions</p>
              <p className="font-medium">
                {image.width} × {image.height}
              </p>
            </div>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImageModal;
