"""Convert the sector meshes dumped by check_v43_campus.cjs to a Blender scene.

blender --background --factory-startup --python source/build_v43_blender.py -- mesh_dump.json Campus_V43.blend
"""

import json
import sys
from pathlib import Path

import bpy


def make_materials():
    materials = {}

    def get(hex_color):
        if hex_color not in materials:
            mat = bpy.data.materials.new("Campus " + hex_color)
            rgb = tuple(int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4))
            mat.diffuse_color = (*rgb, 1)
            mat.use_nodes = True
            shader = mat.node_tree.nodes.get("Principled BSDF")
            shader.inputs["Base Color"].default_value = (*rgb, 1)
            shader.inputs["Roughness"].default_value = .87
            materials[hex_color] = mat
        return materials[hex_color]

    return get


def write_scene(source, destination):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Nam Chen-Xi / Campus V43"
    scene.unit_settings.system = "METRIC"
    get_material = make_materials()
    count = 0
    for sector in json.loads(source.read_text(encoding="utf-8")):
        collection = bpy.data.collections.new(sector["name"])
        scene.collection.children.link(collection)
        for model in sector["meshes"]:
            pos = model["vertices"]
            idx = model["indices"]
            # Three.js is Y-up and Blender is Z-up. Preserve orientation and scale.
            vertices = [(pos[i], -pos[i + 2], pos[i + 1]) for i in range(0, len(pos), 3)]
            triangles = [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)]
            mesh = bpy.data.meshes.new(model["name"])
            mesh.from_pydata(vertices, [], triangles)
            mesh.validate(verbose=False)
            mesh.update()
            obj = bpy.data.objects.new(model["name"], mesh)
            obj.data.materials.append(get_material(model["color"]))
            collection.objects.link(obj)
            count += 1
    print(f"{count} meshes across {len(scene.collection.children)} collections")
    bpy.ops.wm.save_as_mainfile(filepath=str(destination), compress=True)


if __name__ == "__main__":
    input_file, output_file = (Path(p).resolve() for p in sys.argv[sys.argv.index("--") + 1:])
    write_scene(input_file, output_file)
