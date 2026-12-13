//! Renderer-independent, seekable visual effects.
//!
//! Time is supplied by the caller. Reuse a [Frame] and call [Frame::clear] once per
//! output frame. Every call to [Frame::add] appends a layer in drawing order.
//!
//! ```
//! use openvfx::{Frame, Layer, PRESETS};
//! let mut frame = Frame::default();
//! for effect in PRESETS {
//!     frame.add(effect, Layer { seconds: 0.6, seed: 17, ..Layer::default() }).unwrap();
//! }
//! ```
#![forbid(unsafe_code)]
#![warn(missing_docs)]

#[allow(
    dead_code,
    reason = "The first effect has not been selected. These drawing helpers are a draft."
)]
mod brush;
pub use brush::{Color, Mark, Shape};
/// Only implemented effects belong here. The idea catalogue lives in openvfx-atlas.
pub static PRESETS: &[Preset] = &[];

use brush::Scene;

/// Maximum number of marks across layers. A layer that would overflow is rejected.
pub const MAX_MARKS: usize = 16_384;

/// A time-addressable visual study. IDs are stable, table offsets are not.
#[derive(Clone, Copy, Debug)]
pub struct Preset {
    /// Lowercase URL slug.
    pub id: &'static str,
    /// Human-readable label.
    pub title: &'static str,
    /// Catalogue topic that inspired this study.
    pub domain: &'static str,
    /// Distinguishing visual behavior.
    pub description: &'static str,
    /// Duration of one cycle, in seconds.
    pub duration: f32,
    /// Repeats on its own. One-shots finish on a transparent frame.
    pub looping: bool,
    /// Three representative sRGB colors, packed as 0xRRGGBB.
    pub palette: [u32; 3],
    draw: fn(&mut Scene<'_>),
}

/// Look up a built-in study by stable ID.
pub fn preset(id: &str) -> Option<&'static Preset> {
    PRESETS.iter().find(|p| p.id == id)
}

/// A sampled layer. The host supplies local time after applying its own start and speed.
#[derive(Clone, Copy, Debug)]
pub struct Layer {
    /// Local seconds. Negative time represents a layer that has not started.
    pub seconds: f32,
    /// Stable source of per-element variation.
    pub seed: u32,
    /// Population multiplier in 0..=2. Zero hides the entire layer.
    pub density: f32,
    /// Position in units of half the shorter frame edge, x right and y down.
    pub offset: [f32; 2],
    /// Positive uniform scale, up to 16.
    pub scale: f32,
    /// Clockwise rotation in radians.
    pub rotation: f32,
    /// Alpha multiplier in 0..=1.
    pub opacity: f32,
    /// Multiplicative sRGB tint, white by default.
    pub tint: Color,
}

impl Default for Layer {
    fn default() -> Self {
        Self {
            seconds: 0.,
            seed: 1,
            density: 1.,
            offset: [0., 0.],
            scale: 1.,
            rotation: 0.,
            opacity: 1.,
            tint: Color::hex(0xffffff),
        }
    }
}

impl Layer {
    /// Validate public values before crossing a renderer or FFI boundary.
    pub fn is_valid(&self) -> bool {
        self.seconds.is_finite()
            && self.rotation.is_finite()
            && self.offset.iter().all(|v| v.is_finite() && v.abs() <= 64.)
            && self.scale > 0.
            && self.scale <= 16.
            && (0.0..=2.).contains(&self.density)
            && (0.0..=1.).contains(&self.opacity)
            && self.tint.is_valid()
    }
}

/// The error from attempting to append an invalid or excessive layer.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SampleError {
    /// Non-finite or out-of-range parameter.
    InvalidLayer,
    /// No marks from this layer were retained. Previously appended layers remain intact.
    Capacity,
}

impl std::fmt::Display for SampleError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(match self {
            Self::InvalidLayer => "layer parameters are outside the supported range",
            Self::Capacity => "frame exceeds the mark budget",
        })
    }
}
impl std::error::Error for SampleError {}

/// Reusable command buffer. A frame can be read by any renderer.
#[derive(Default, Debug)]
pub struct Frame {
    marks: Vec<Mark>,
}

impl Frame {
    /// Discard marks, keeping allocated storage.
    pub fn clear(&mut self) {
        self.marks.clear();
    }
    /// Borrow the complete buffer in back-to-front order.
    pub fn marks(&self) -> &[Mark] {
        &self.marks
    }
    /// Append one effect at an arbitrary instant. Returns its visible mark count.
    pub fn add(&mut self, preset: &Preset, layer: Layer) -> Result<usize, SampleError> {
        if !layer.is_valid() {
            return Err(SampleError::InvalidLayer);
        }
        if layer.seconds < 0.
            || layer.density == 0.
            || layer.opacity == 0.
            || (!preset.looping && layer.seconds >= preset.duration)
        {
            return Ok(0);
        }
        let start = self.marks.len();
        let mut scene = Scene::new(&mut self.marks, layer, preset);
        (preset.draw)(&mut scene);
        if scene.exhausted {
            self.marks.truncate(start);
            return Err(SampleError::Capacity);
        }
        Ok(self.marks.len() - start)
    }
}
