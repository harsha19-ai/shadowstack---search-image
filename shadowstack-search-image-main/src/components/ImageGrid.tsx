import { ImageResult } from "@/types/image";
import ImageCard from "./ImageCard";
import { Skeleton } from "@/components/ui/skeleton";

interface ImageGridProps {
  images: ImageResult[];
  isLoading: boolean;
  onImageClick: (image: ImageResult) => void;
}

const ImageGrid = ({ images, isLoading, onImageClick }: ImageGridProps) => {
  if (isLoading) {
    return (
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4 mt-8">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton
            key={i}
            className="w-full h-64 rounded-xl glass animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <div className="text-center space-y-2 opacity-50">
          <p className="text-xl text-muted-foreground">
            Start your search to discover amazing images
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4 mt-8 animate-in fade-in duration-500">
      {images.map((image) => (
        <ImageCard key={image.id} image={image} onClick={onImageClick} />
      ))}
    </div>
  );
};

export default ImageGrid;
