using System;
using UnityEngine;

// Assign straight pages for default/normal sheets, or add pages and the additive material for add.
[RequireComponent(typeof(SpriteRenderer))]
public sealed class OpenVfxSheet : MonoBehaviour
{
    public TextAsset sheetJson;
    public Texture2D[] atlasPages;
    public Material additiveMaterial;
    public Light pointLight; // Optional child, not the sprite's own transform.
    [Min(0)] public float lightGain = 1;
    public bool autoplay = true;
    public event Action<SheetEvent> SheetEventFired;
    public event Action Finished;

    // JsonUtility reads fields by name. The sheet already contains the atlas rectangles.
    [Serializable] public class SheetEvent
    {
        public string type, name;
        public int frame;
        public double time;
        public float pitch, volume, shake, hitstop, zoom;
        public bool loop;
        public Asset asset;
    }
    [Serializable] public class Asset { public string url; }
    [Serializable] class Sample { public float x, y, z, r, g, b, intensity, radius; }
    [Serializable] class Frame { public int page, x, y; public double start, duration; public Sample[] lights; }
    [Serializable] class Cell { public int width, height; }
    [Serializable] class Pivot { public float x, y; }
    [Serializable] class Page { public string image; public int width, height; }
    [Serializable] class Atlas { public Page[] pages; }
    [Serializable] class Split { public Atlas add; }
    [Serializable] class Images { public Atlas straight; public Split split; }
    [Serializable] class Section { public int from, count; }
    [Serializable] class Sections { public Section loop; }
    [Serializable] class Sheet
    {
        public string format, blend, recommended;
        public int version;
        public bool bakeable;
        public float pixelsPerUnit;
        public Cell cell;
        public Pivot pivot;
        public Images images;
        public Sections sections;
        public Frame[] frames;
        public SheetEvent[] events;
    }

    Sheet sheet;
    SpriteRenderer display;
    Sprite[] sprites;
    bool[] sent;
    bool playing, released;
    int index;
    double elapsed;
    float lightDepth;

    void Awake()
    {
        display = GetComponent<SpriteRenderer>();
        display.sprite = null;
        if (pointLight != null)
        {
            pointLight.enabled = false;
            lightDepth = pointLight.transform.localPosition.z;
        }
        var data = sheetJson == null ? null : JsonUtility.FromJson<Sheet>(sheetJson.text);
        if (data == null || data.format != "openvfx-sheet" || data.version != 1 || !data.bakeable)
        {
            Debug.LogError("Assign a bakeable OpenVFX v1 sheet (not the atlas JSON).", this);
            return;
        }
        bool additive = data.blend == "add";
        bool normal = string.IsNullOrEmpty(data.blend) || data.blend == "normal";
        if (!(additive && data.recommended == "split") &&
            !(normal && (data.recommended == "premultiplied" || data.recommended == "straight")))
        {
            Debug.LogError($"Unsupported sheet blend/recommendation: {data.blend} / {data.recommended}", this);
            return;
        }
        if (additive)
        {
            if (additiveMaterial == null || additiveMaterial.shader.name != "OpenVFX/Sheet Add" || !additiveMaterial.shader.isSupported)
            {
                Debug.LogError("Assign a supported OpenVFX/Sheet Add material for this additive sheet.", this);
                return;
            }
            display.sharedMaterial = additiveMaterial;
        }
        var pages = additive ? data.images.split.add.pages : data.images.straight.pages;
        for (int i = 0; i < pages.Length; i++)
        {
            var page = pages[i];
            var texture = atlasPages != null && i < atlasPages.Length ? atlasPages[i] : null;
            if (texture == null || texture.name + ".png" != page.image || texture.width != page.width || texture.height != page.height)
            {
                Debug.LogError($"Assign {page.image} at index {i}, at its original size.", this);
                return;
            }
        }
        sheet = data;
        // JsonUtility supplies 0 for a missing frame. Resolve time-only events past the first cell.
        foreach (var e in sheet.events)
            if (e.frame == 0)
                while (e.frame + 1 < sheet.frames.Length && sheet.frames[e.frame + 1].start <= e.time) e.frame++;
        sent = new bool[sheet.events.Length];
        sprites = new Sprite[sheet.frames.Length];
        int w = sheet.cell.width, h = sheet.cell.height;
        // Unity measures atlas rectangles and pivots from the bottom left.
        var pivot = new Vector2(sheet.pivot.x / w, 1 - sheet.pivot.y / h);
        for (int i = 0; i < sprites.Length; i++)
        {
            var frame = sheet.frames[i];
            var texture = atlasPages[frame.page];
            var rect = new Rect(frame.x, texture.height - frame.y - h, w, h);
            sprites[i] = Sprite.Create(texture, rect, pivot, sheet.pixelsPerUnit, 0, SpriteMeshType.FullRect);
        }
    }

    void Start() { if (autoplay) Play(); }

    public void Play()
    {
        if (sheet == null) return;
        Array.Clear(sent, 0, sent.Length);
        released = false;
        playing = true;
        index = 0;
        elapsed = 0;
        ShowFrame();
        Dispatch();
    }

    public void Release() { released = true; }

    void Update()
    {
        if (!playing) return;
        elapsed += Time.deltaTime;
        var loop = sheet.sections.loop;
        // Keep fractional time and deliver events even for frames crossed in one update.
        while (elapsed >= sheet.frames[index].duration)
        {
            Dispatch();
            elapsed -= sheet.frames[index].duration;
            index++;
            if (loop != null && loop.count > 0)
            {
                if (released && index == loop.from) index += loop.count; // Released during intro.
                else if (!released && index == loop.from + loop.count) index = loop.from;
            }
            if (index == sprites.Length)
            {
                playing = false;
                display.sprite = null;
                if (pointLight != null) pointLight.enabled = false;
                Finished?.Invoke();
                return;
            }
            ShowFrame();
        }
        Dispatch();
    }

    void Dispatch()
    {
        var frame = sheet.frames[index];
        for (int i = 0; i < sent.Length; i++)
        {
            var e = sheet.events[i];
            if (sent[i] || e.frame != index || (elapsed < frame.duration && frame.start + elapsed < e.time)) continue;
            sent[i] = true;
            SheetEventFired?.Invoke(e);
        }
    }

    void ShowFrame()
    {
        display.sprite = sprites[index];
        if (pointLight == null) return;
        Sample best = null;
        var lights = sheet.frames[index].lights;
        if (lights != null)
            foreach (var sample in lights)
                if (best == null || sample.intensity > best.intensity) best = sample;
        pointLight.enabled = best != null && lightGain > 0;
        if (!pointLight.enabled) return;
        float unit = sheet.pixelsPerUnit;
        pointLight.transform.localPosition = new Vector3(best.x / unit, -best.y / unit, lightDepth + best.z / unit);
        pointLight.color = new Color(best.r, best.g, best.b);
        pointLight.intensity = best.intensity * lightGain;
        pointLight.range = best.radius / unit * Mathf.Abs(transform.lossyScale.x);
    }

    void OnDisable()
    {
        playing = false;
        if (display != null) display.sprite = null;
        if (pointLight != null) pointLight.enabled = false;
    }

    void OnDestroy()
    {
        if (sprites != null) foreach (var sprite in sprites) Destroy(sprite);
    }
}
