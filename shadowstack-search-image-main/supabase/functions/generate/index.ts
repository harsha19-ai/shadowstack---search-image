import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ImageResult {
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

async function generateImageWithStability(prompt: string): Promise<string | null> {
  const apiKey = Deno.env.get('STABILITY_API_KEY');
  if (!apiKey) {
    console.error('STABILITY_API_KEY not configured');
    return null;
  }

  const enhancedPrompt = `Ultra-high-quality 1920x1080 realistic image of ${prompt}, detailed textures, cinematic lighting, sharp focus, natural colors, photorealistic, no watermark, no text, HDR`;
  const negativePrompt = 'watermark, text, lowres, blurry, distorted, extra limbs, deformed, ugly, unrealistic, cartoon, signature, logo';

  try {
    const response = await fetch(
      'https://api.stability.ai/v2beta/stable-image/generate/core',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'image/*',
        },
        body: new URLSearchParams({
          prompt: enhancedPrompt,
          negative_prompt: negativePrompt,
          aspect_ratio: '16:9',
          output_format: 'jpeg',
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Stability API error:', response.status, errorText);
      return null;
    }

    const imageBlob = await response.blob();
    const arrayBuffer = await imageBlob.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
    return `data:image/jpeg;base64,${base64}`;
  } catch (error) {
    console.error('Image generation failed:', error);
    return null;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, count = 2 } = await req.json();

    if (!query) {
      return new Response(
        JSON.stringify({ error: 'Query required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Generating ${count} images for query:`, query);

    const generationPromises: Promise<string | null>[] = [];
    for (let i = 0; i < count; i++) {
      generationPromises.push(generateImageWithStability(query));
    }

    const generatedImages = await Promise.all(generationPromises);
    const validImages = generatedImages.filter((img): img is string => img !== null);

    const results: ImageResult[] = validImages.map((base64Image, index) => ({
      id: `generated-${Date.now()}-${index}`,
      thumbUrl: base64Image,
      fullUrl: base64Image,
      width: 1920,
      height: 1080,
      source: 'AI Generated',
      license: 'Generated',
      generated: true,
      author: 'ShadowStock AI',
      downloadUrl: base64Image,
      alt: query,
    }));

    console.log(`Successfully generated ${results.length} images`);

    return new Response(
      JSON.stringify({ images: results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Generate error:', error);
    return new Response(
      JSON.stringify({ error: 'Generation failed', details: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
