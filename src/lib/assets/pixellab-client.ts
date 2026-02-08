/**
 * PixelLab API client for generating pixel art assets.
 * Wraps the PixelLab REST API for use in server-side code.
 * In MCP context, these calls are proxied through the MCP server.
 */
export interface IsometricTileRequest {
  description: string;
  size?: number;
  tileShape?: 'thick tile' | 'thin tile' | 'block';
}

export interface MapObjectRequest {
  description: string;
  width?: number;
  height?: number;
  view?: 'low top-down' | 'high top-down' | 'side';
}

export interface PixelLabResult {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  imageUrl?: string;
  imageData?: Uint8Array;
}

export class PixelLabClient {
  private readonly baseUrl = 'https://api.pixellab.ai/v1';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Create an isometric tile (ground tiles).
   * Estimated time: 10-20 seconds.
   */
  async createIsometricTile(request: IsometricTileRequest): Promise<PixelLabResult> {
    const response = await fetch(`${this.baseUrl}/generate-isometric-tile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        description: request.description,
        size: request.size ?? 32,
        tile_shape: request.tileShape ?? 'block',
      }),
    });

    if (!response.ok) {
      throw new Error(`PixelLab isometric tile failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      id: data.id ?? 'direct',
      status: 'completed',
      imageUrl: data.image_url,
      imageData: data.image ? this.base64ToUint8Array(data.image) : undefined,
    };
  }

  /**
   * Create a map object (buildings, decorations with transparent bg).
   * Estimated time: 15-30 seconds.
   */
  async createMapObject(request: MapObjectRequest): Promise<PixelLabResult> {
    const response = await fetch(`${this.baseUrl}/generate-map-object`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        description: request.description,
        width: request.width ?? 32,
        height: request.height ?? 32,
        view: request.view ?? 'low top-down',
      }),
    });

    if (!response.ok) {
      throw new Error(`PixelLab map object failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      id: data.id ?? 'direct',
      status: 'completed',
      imageUrl: data.image_url,
      imageData: data.image ? this.base64ToUint8Array(data.image) : undefined,
    };
  }

  /**
   * Download image from URL and return as Uint8Array.
   */
  async downloadImage(url: string): Promise<Uint8Array> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
}
