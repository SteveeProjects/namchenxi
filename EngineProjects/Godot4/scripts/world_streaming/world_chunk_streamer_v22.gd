extends Node3D
# V22 Minecraft-Style 12-Region World Chunk Streamer for Godot 4.x
# Uses LoadRadius (29m), UnloadRadius (41m — 12m Hysteresis), Predictive Lookahead, and AI Chunk Pinning.

@export var load_radius: float = 29.0
@export var unload_radius: float = 41.0
@export var min_dwell_sec: float = 1.4

var chunks: Dictionary = {}
