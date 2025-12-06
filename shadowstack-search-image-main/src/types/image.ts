export interface ImageResult {
  id: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  source: string;
  license: string;
  generated: boolean;
  author: string;
  downloadUrl: string;
  alt?: string;
}
