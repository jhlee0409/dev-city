#!/usr/bin/env node

import { readdir } from 'fs/promises';
import { join, basename, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import sharp from 'sharp';
import { writeFile, mkdir } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROJECT_ROOT = join(__dirname, '..');
const ASSETS_DIR = join(PROJECT_ROOT, 'public', 'assets');
const OUTPUT_DIR = join(PROJECT_ROOT, 'public', 'assets', 'atlas');

const CATEGORIES = [
  { name: 'tiles', width: 64, height: 64 },
  { name: 'buildings', width: 64, height: 64 }, // Max size, actual varies
  { name: 'decor', width: 32, height: 32 }
];

const PADDING = 1;
const MAX_ATLAS_SIZE = 2048;

/**
 * Get the next power of 2 for a given number
 */
function nextPowerOf2(n) {
  return Math.pow(2, Math.ceil(Math.log2(n)));
}

/**
 * Read all PNG files from a directory
 */
async function getPngFiles(dir) {
  try {
    const files = await readdir(dir);
    return files
      .filter(f => extname(f).toLowerCase() === '.png')
      .map(f => join(dir, f));
  } catch (err) {
    console.warn(`Warning: Could not read directory ${dir}:`, err.message);
    return [];
  }
}

/**
 * Get image dimensions using sharp
 */
async function getImageInfo(filePath) {
  const metadata = await sharp(filePath).metadata();
  return {
    path: filePath,
    name: basename(filePath, '.png'),
    width: metadata.width,
    height: metadata.height
  };
}

/**
 * Simple row-based sprite packing algorithm
 */
function packSprites(sprites) {
  // Sort by height (tallest first) for better packing
  const sorted = [...sprites].sort((a, b) => b.height - a.height);

  const frames = {};
  let currentX = 0;
  let currentY = 0;
  let rowHeight = 0;
  let maxWidth = 0;
  let maxHeight = 0;

  for (const sprite of sorted) {
    const spriteWidth = sprite.width + PADDING * 2;
    const spriteHeight = sprite.height + PADDING * 2;

    // Start a new row if current sprite doesn't fit
    if (currentX + spriteWidth > MAX_ATLAS_SIZE) {
      currentX = 0;
      currentY += rowHeight;
      rowHeight = 0;
    }

    // Place sprite
    const x = currentX + PADDING;
    const y = currentY + PADDING;

    frames[sprite.name] = {
      frame: {
        x,
        y,
        w: sprite.width,
        h: sprite.height
      },
      sourceSize: {
        w: sprite.width,
        h: sprite.height
      },
      spriteSourceSize: {
        x: 0,
        y: 0,
        w: sprite.width,
        h: sprite.height
      }
    };

    // Update position and dimensions
    currentX += spriteWidth;
    rowHeight = Math.max(rowHeight, spriteHeight);
    maxWidth = Math.max(maxWidth, currentX);
    maxHeight = Math.max(maxHeight, currentY + rowHeight);
  }

  // Round up to power of 2
  const atlasWidth = nextPowerOf2(maxWidth);
  const atlasHeight = nextPowerOf2(maxHeight);

  return {
    frames,
    width: atlasWidth,
    height: atlasHeight
  };
}

/**
 * Generate sprite atlas for a category
 */
async function generateAtlas(category) {
  const categoryDir = join(ASSETS_DIR, category.name);
  const pngFiles = await getPngFiles(categoryDir);

  if (pngFiles.length === 0) {
    console.log(`No PNG files found in ${category.name}, skipping...`);
    return;
  }

  console.log(`Processing ${category.name}: ${pngFiles.length} sprites`);

  // Get image info for all sprites
  const sprites = await Promise.all(pngFiles.map(getImageInfo));

  // Pack sprites into atlas
  const { frames, width, height } = packSprites(sprites);

  console.log(`  Atlas size: ${width}x${height}`);

  // Create composite image
  const compositeOps = sprites.map(sprite => ({
    input: sprite.path,
    left: frames[sprite.name].frame.x,
    top: frames[sprite.name].frame.y
  }));

  const atlasBuffer = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite(compositeOps)
    .png()
    .toBuffer();

  // Write atlas PNG
  const atlasPngPath = join(OUTPUT_DIR, `${category.name}.png`);
  await writeFile(atlasPngPath, atlasBuffer);
  console.log(`  Generated ${atlasPngPath}`);

  // Create PixiJS spritesheet JSON
  const spritesheet = {
    frames,
    meta: {
      image: `${category.name}.png`,
      format: 'RGBA8888',
      size: { w: width, h: height },
      scale: 1
    }
  };

  // Write JSON manifest
  const atlasJsonPath = join(OUTPUT_DIR, `${category.name}.json`);
  await writeFile(atlasJsonPath, JSON.stringify(spritesheet, null, 2));
  console.log(`  Generated ${atlasJsonPath}`);
}

/**
 * Main execution
 */
async function main() {
  console.log('Generating sprite atlases...\n');

  // Create output directory
  await mkdir(OUTPUT_DIR, { recursive: true });

  // Generate atlas for each category
  for (const category of CATEGORIES) {
    await generateAtlas(category);
  }

  console.log('\nAtlas generation complete!');
}

main().catch(err => {
  console.error('Error generating atlases:', err);
  process.exit(1);
});
