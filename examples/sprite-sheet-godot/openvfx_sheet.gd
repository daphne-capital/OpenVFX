extends Node2D
## Godot 4. Attach to a Node2D and select the sheet JSON, not a .atlas.json.

signal sheet_event(data: Dictionary)
signal finished

@export_file("*.json") var sheet_path: String
@export var autoplay := true
@export var light_gain := 1.0

var _sheet: Dictionary
var _sprite := AnimatedSprite2D.new()
var _light := PointLight2D.new()
var _index := 0
var _elapsed := 0.0
var _released := false
var _sent := {}


func _ready() -> void:
	set_process(false)
	var data = JSON.parse_string(FileAccess.get_file_as_string(sheet_path))
	if not data is Dictionary or data.get("format") != "openvfx-sheet" or data.get("version") != 1 or not data.get("bakeable"):
		push_error("Choose a bakeable OpenVFX v1 sheet: " + sheet_path)
		return
	var mode: String = data.get("blend", "normal")
	var recommended: String = data.get("recommended", "")
	var additive := mode == "add"
	if not ((additive and recommended == "split") or (mode == "normal" and recommended in ["premultiplied", "straight"])):
		push_error("Unsupported sheet blend/recommendation: %s / %s" % [mode, recommended])
		return
	# The split add page is opaque RGB; its normal partner is empty for a whole-effect add.
	var atlas: Dictionary = data.images.split.add if additive else data.images.premultiplied
	var pages: Array[Texture2D] = []
	for page in atlas.pages:
		var path := sheet_path.get_base_dir().path_join(page.image)
		var texture := load(path) as Texture2D
		if not texture or texture.get_size() != Vector2(page.width, page.height):
			push_error("Missing or resized atlas: " + path)
			return
		pages.append(texture)

	# Use the sheet rectangles directly: the atlas grid includes padding.
	var library := SpriteFrames.new()
	for frame in data.frames:
		var cell := AtlasTexture.new()
		cell.atlas = pages[int(frame.page)]
		cell.region = Rect2(frame.x, frame.y, data.cell.width, data.cell.height)
		cell.filter_clip = true
		library.add_frame(&"default", cell)
	_sprite.sprite_frames = library
	_sprite.centered = false
	_sprite.offset = -Vector2(data.pivot.x, data.pivot.y)
	var blend := CanvasItemMaterial.new()
	blend.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD if additive else CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
	blend.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
	_sprite.material = blend
	_sprite.hide()
	add_child(_sprite)

	# PointLight2D needs a texture. Make a soft disc instead of requiring another asset.
	var disc := GradientTexture2D.new()
	disc.gradient = Gradient.new()
	disc.gradient.colors = PackedColorArray([Color.WHITE, Color(0, 0, 0, 0)])
	disc.fill = GradientTexture2D.FILL_RADIAL
	disc.fill_from = Vector2(0.5, 0.5)
	disc.fill_to = Vector2(1.0, 0.5)
	_light.texture = disc
	_light.enabled = false
	add_child(_light)
	# Only time is required for an event. Normal bakes already supply the frame.
	for event in data.events:
		if not event.has("frame"):
			var at := 0
			while at + 1 < data.frames.size() and data.frames[at + 1].start <= event.time:
				at += 1
			event.frame = at
	_sheet = data
	if autoplay:
		play()


func play() -> void:
	if _sheet.is_empty():
		return
	_sent.clear()
	_released = false
	_elapsed = 0.0
	_index = 0
	_sprite.show()
	set_process(true)
	_show_frame()
	_dispatch()


func release() -> void:
	_released = true


func _process(delta: float) -> void:
	_elapsed += delta
	# Keep the remainder and visit every crossed frame, even after a slow update.
	while _elapsed >= _sheet.frames[_index].duration:
		_dispatch()
		_elapsed -= _sheet.frames[_index].duration
		_index += 1
		var loop: Dictionary = _sheet.sections.get("loop", {})
		if not loop.is_empty():
			if _released and _index == int(loop.from): # Released during the intro.
				_index += int(loop.count)
			elif not _released and _index == int(loop.from + loop.count):
				_index = int(loop.from)
		if _index == _sheet.frames.size():
			set_process(false)
			_sprite.hide()
			_light.enabled = false
			finished.emit()
			return
		_show_frame()
	_dispatch()


func _dispatch() -> void:
	var frame: Dictionary = _sheet.frames[_index]
	for i in range(_sheet.events.size()):
		var event: Dictionary = _sheet.events[i]
		if not _sent.has(i) and event.frame == _index and (_elapsed >= frame.duration or frame.start + _elapsed >= event.time):
			_sent[i] = true
			sheet_event.emit(event)


func _show_frame() -> void:
	_sprite.frame = _index
	var best: Dictionary = {}
	for sample in _sheet.frames[_index].get("lights", []):
		if sample.intensity > best.get("intensity", 0.0):
			best = sample
	_light.enabled = not best.is_empty() and light_gain > 0.0
	if _light.enabled:
		_light.position = Vector2(best.x, best.y)
		_light.color = Color(best.r, best.g, best.b)
		_light.energy = best.intensity * light_gain
		_light.texture_scale = 2.0 * best.radius / _light.texture.get_width()
