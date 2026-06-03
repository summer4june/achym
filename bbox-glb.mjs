/**
 * Get bounding box + center of building.glb to tune camera keyframes.
 * Run: node bbox-glb.mjs
 */
import { readFileSync } from 'fs';

function getGLBBBox(filepath) {
  const buf = readFileSync(filepath);
  
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546C67) { console.error('Not GLB'); return; }
  
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  
  // Binary chunk start
  const binStart = 20 + jsonLen + 8; // skip chunk1 header (length+type)
  
  // Find all POSITION accessors
  const accessors = gltf.accessors || [];
  const bufferViews = gltf.bufferViews || [];
  
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let found = false;
  
  // Use min/max from accessor if available (most exporters set this)
  for (const acc of accessors) {
    if (acc.type === 'VEC3' && acc.min && acc.max) {
      minX = Math.min(minX, acc.min[0]);
      minY = Math.min(minY, acc.min[1]);
      minZ = Math.min(minZ, acc.min[2]);
      maxX = Math.max(maxX, acc.max[0]);
      maxY = Math.max(maxY, acc.max[1]);
      maxZ = Math.max(maxZ, acc.max[2]);
      found = true;
    }
  }
  
  if (!found) {
    console.log(filepath, '— no accessor min/max found');
    return;
  }
  
  const sizeX = maxX - minX;
  const sizeY = maxY - minY;
  const sizeZ = maxZ - minZ;
  const ctrX = (minX + maxX) / 2;
  const ctrY = (minY + maxY) / 2;
  const ctrZ = (minZ + maxZ) / 2;
  
  console.log(`\n=== ${filepath.split('/').pop()} ===`);
  console.log(`  Min:    (${minX.toFixed(2)}, ${minY.toFixed(2)}, ${minZ.toFixed(2)})`);
  console.log(`  Max:    (${maxX.toFixed(2)}, ${maxY.toFixed(2)}, ${maxZ.toFixed(2)})`);
  console.log(`  Size:   ${sizeX.toFixed(2)} x ${sizeY.toFixed(2)} x ${sizeZ.toFixed(2)}`);
  console.log(`  Center: (${ctrX.toFixed(2)}, ${ctrY.toFixed(2)}, ${ctrZ.toFixed(2)})`);
  console.log(`\n  → After centering at origin (position.sub(center)):`);
  console.log(`    Height (Y): 0 to ${(maxY - ctrY).toFixed(2)}`);
  console.log(`    Width (X):  ${(minX - ctrX).toFixed(2)} to ${(maxX - ctrX).toFixed(2)}`);
  console.log(`    Depth (Z):  ${(minZ - ctrZ).toFixed(2)} to ${(maxZ - ctrZ).toFixed(2)}`);
}

if (process.argv[2]) {
  getGLBBBox(process.argv[2]);
} else {
  getGLBBBox('/Users/Vikas/Desktop/achym/public/models/building.glb');
  getGLBBBox('/Users/Vikas/Desktop/achym/public/models/floor.glb');
}
