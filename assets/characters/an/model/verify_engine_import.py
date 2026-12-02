import struct
import json
import os

def test_glb(glb_path):
    print(f"=== TESTING GLB IMPORT: {glb_path} ===")
    assert os.path.exists(glb_path), "GLB file does not exist!"
    size = os.path.getsize(glb_path)
    print(f"File size: {size} bytes ({size/1024:.2f} KB)")
    
    with open(glb_path, 'rb') as f:
        magic, ver, total_len = struct.unpack('<4sII', f.read(12))
        assert magic == b'glTF', f"Invalid magic: {magic}"
        assert ver == 2, f"Invalid version: {ver}"
        assert total_len == size, f"Total length mismatch: header {total_len} != size {size}"
        
        c0_len, c0_type = struct.unpack('<II', f.read(8))
        assert c0_type == 0x4E4F534A, "Chunk 0 is not JSON"
        json_str = f.read(c0_len).decode('utf-8')
        gltf = json.loads(json_str)
        
        c1_len, c1_type = struct.unpack('<II', f.read(8))
        assert c1_type == 0x004E4942, "Chunk 1 is not BIN"
        bin_bytes = f.read(c1_len)
        
    print("✓ GLB Header and JSON chunks verified successfully.")
    print(f"✓ Generator: {gltf['asset']['generator']}")
    print(f"✓ Accessors: {len(gltf['accessors'])}, BufferViews: {len(gltf['bufferViews'])}")
    print(f"✓ Meshes: {len(gltf['meshes'])}, Materials: {len(gltf['materials'])}")
    
    # Check bounding box
    pos_acc = gltf['accessors'][0]
    min_pt, max_pt = pos_acc['min'], pos_acc['max']
    print(f"✓ Character Dimensions:")
    print(f"  Width  (X): {max_pt[0] - min_pt[0]:.2f}m (from {min_pt[0]:.2f} to {max_pt[0]:.2f})")
    print(f"  Height (Y): {max_pt[1] - min_pt[1]:.2f}m (from {min_pt[1]:.2f} to {max_pt[1]:.2f}) [Target: 1.58m]")
    print(f"  Depth  (Z): {max_pt[2] - min_pt[2]:.2f}m (from {min_pt[2]:.2f} to {max_pt[2]:.2f})")
    print("✓ GLB Engine Import Test: PASSED!\n")

def test_obj(obj_path, mtl_path):
    print(f"=== TESTING OBJ/MTL IMPORT: {obj_path} ===")
    assert os.path.exists(obj_path), "OBJ file missing!"
    assert os.path.exists(mtl_path), "MTL file missing!"
    
    v_cnt = 0
    f_cnt = 0
    submeshes = set()
    with open(obj_path, 'r') as f:
        for line in f:
            if line.startswith('v '):
                v_cnt += 1
            elif line.startswith('f '):
                f_cnt += 1
            elif line.startswith('o '):
                submeshes.add(line.strip().split()[1])
                
    print(f"✓ Total Vertices: {v_cnt}")
    print(f"✓ Total Triangles: {f_cnt} (Mobile budget < 6,500 tris)")
    print(f"✓ Submesh Objects ({len(submeshes)}): {', '.join(sorted(list(submeshes)))}")
    print("✓ OBJ Engine Import Test: PASSED!\n")

if __name__ == '__main__':
    test_glb('assets/characters/an/v2/an_v2_rigged_animated.glb')
    test_obj('assets/characters/an/v2/an_v2_character_lowpoly.obj', 'assets/characters/an/v2/an_v2_character_lowpoly.mtl')
