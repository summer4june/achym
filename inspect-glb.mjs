/**
 * Inspect GLB file structure: mesh names, bounding boxes, hierarchy
 * Run: node inspect-glb.mjs
 */
import { readFileSync } from 'fs';
import path from 'path';

// Minimal GLB parser — reads JSON chunk to get node/mesh names
function inspectGLB(filepath) {
  const buf = readFileSync(filepath);
  
  // GLB header: magic (4), version (4), length (4)
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546C67) {
    console.error('Not a valid GLB file');
    return;
  }
  
  // Chunk 0: JSON
  const chunk0Length = buf.readUInt32LE(12);
  const chunk0Type = buf.readUInt32LE(16); // 0x4E4F534A = JSON
  const jsonStr = buf.toString('utf8', 20, 20 + chunk0Length);
  const gltf = JSON.parse(jsonStr);
  
  console.log('\n===', path.basename(filepath), '===');
  
  // Nodes
  if (gltf.nodes) {
    console.log(`\nNodes (${gltf.nodes.length} total):`);
    gltf.nodes.forEach((n, i) => {
      const hasMesh = n.mesh !== undefined;
      const hasChildren = n.children && n.children.length > 0;
      if (n.name) {
        console.log(`  [${i}] "${n.name}" ${hasMesh ? '(mesh:'+n.mesh+')' : ''} ${hasChildren ? '(children:'+n.children.length+')' : ''}`);
      }
    });
  }
  
  // Meshes
  if (gltf.meshes) {
    console.log(`\nMeshes (${gltf.meshes.length} total):`);
    gltf.meshes.slice(0, 40).forEach((m, i) => {
      console.log(`  [${i}] "${m.name || '(unnamed)'}"`);
    });
    if (gltf.meshes.length > 40) console.log(`  ... and ${gltf.meshes.length - 40} more`);
  }
  
  // Scene root nodes
  if (gltf.scenes && gltf.scenes[0]) {
    console.log(`\nScene root nodes: [${gltf.scenes[0].nodes?.join(', ')}]`);
  }
}

inspectGLB('/Users/Vikas/Desktop/achym/public/models/building.glb');
inspectGLB('/Users/Vikas/Desktop/achym/public/models/floor.glb');
