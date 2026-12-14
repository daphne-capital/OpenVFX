use crate::{Layer, MAX_MARKS, Preset};
use std::f32::consts::{PI, TAU};

/// The silhouette and coverage function of a mark, shared with native and web renderers.
#[repr(u32)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Shape {
    /// Ellipse with an antialiased edge.
    Disc = 0,
    /// Soft elliptical glow fading to zero at its boundary.
    Glow = 1,
    /// Hollow ellipse. Detail is its relative stroke width.
    Ring = 2,
    /// Four pointed lozenge.
    Diamond = 3,
    /// Two joined curves meeting at sharp tips.
    Leaf = 4,
    /// Soft cloud with an irregular perimeter.
    Mist = 5,
    /// Oriented rectangular stroke.
    Stroke = 6,
}

/// Unpremultiplied sRGB in the unit interval.
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Color {
    /// Red.
    pub r: f32,
    /// Green.
    pub g: f32,
    /// Blue.
    pub b: f32,
}
impl Color {
    /// Construct a color from the low 24 bits (0xRRGGBB).
    pub const fn hex(n: u32) -> Self {
        Self {
            r: ((n >> 16) & 255) as f32 / 255.,
            g: ((n >> 8) & 255) as f32 / 255.,
            b: (n & 255) as f32 / 255.,
        }
    }
    /// Component-wise interpolation with a clamped factor.
    pub fn mix(self, b: Self, t: f32) -> Self {
        let t = if t.is_nan() { 0. } else { t.clamp(0., 1.) };
        Self {
            r: self.r + (b.r - self.r) * t,
            g: self.g + (b.g - self.g) * t,
            b: self.b + (b.b - self.b) * t,
        }
    }
    pub(crate) fn is_valid(self) -> bool {
        [self.r, self.g, self.b]
            .iter()
            .all(|v| (0.0..=1.0).contains(v))
    }
    fn is_finite(self) -> bool {
        self.r.is_finite() && self.g.is_finite() && self.b.is_finite()
    }
    fn clamped(self) -> Self {
        Self {
            r: self.r.clamp(0., 1.),
            g: self.g.clamp(0., 1.),
            b: self.b.clamp(0., 1.),
        }
    }
    fn tint(self, b: Self) -> Self {
        Self {
            r: self.r * b.r,
            g: self.g * b.g,
            b: self.b * b.b,
        }
    }
}

/// One 48-byte draw command, laid out identically in Rust, C and WebAssembly.
/// X/Y radii are measured along the mark's local axes.
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Mark {
    /// X coordinate relative to the frame center.
    pub x: f32,
    /// Y coordinate relative to the frame center.
    pub y: f32,
    /// Optional depth for host renderers. Positive is closer.
    pub z: f32,
    /// Horizontal radius.
    pub rx: f32,
    /// Vertical radius.
    pub ry: f32,
    /// Rotation in clockwise radians.
    pub angle: f32,
    /// Straight sRGB color.
    pub color: Color,
    /// Straight opacity.
    pub opacity: f32,
    /// Coverage function.
    pub shape: Shape,
    /// Shape-specific parameter, e.g. fractional ring width.
    pub detail: f32,
}
const _: () = assert!(std::mem::size_of::<Mark>() == 48);

pub(crate) type P = (f32, f32);
pub(crate) fn unit(a: f32) -> P {
    (a.cos(), a.sin())
}
pub(crate) fn polar(a: f32, r: f32) -> P {
    (r * a.cos(), r * a.sin())
}
pub(crate) fn cycle(t: f32) -> f32 {
    (t * TAU).sin()
}
pub(crate) fn fade(t: f32) -> f32 {
    (t * PI).sin().max(0.)
}
pub(crate) fn smooth(t: f32) -> f32 {
    let t = if t.is_nan() { 0. } else { t.clamp(0., 1.) };
    t * t * (3. - 2. * t)
}
pub(crate) fn hash(mut v: u32) -> u32 {
    v ^= v >> 16;
    v = v.wrapping_mul(0x7feb352d);
    v ^= v >> 15;
    v = v.wrapping_mul(0x846ca68b);
    v ^ (v >> 16)
}

pub(crate) struct Scene<'a> {
    marks: &'a mut Vec<Mark>,
    pub layer: Layer,
    pub t: f32,
    pub a: Color,
    pub b: Color,
    pub c: Color,
    pub exhausted: bool,
    rot: P,
}

impl<'a> Scene<'a> {
    pub fn new(marks: &'a mut Vec<Mark>, layer: Layer, p: &Preset) -> Self {
        let [a, b, c] = p.palette.map(Color::hex);
        Self {
            marks,
            layer,
            t: (layer.seconds % p.duration) / p.duration,
            a,
            b,
            c,
            exhausted: false,
            rot: unit(layer.rotation),
        }
    }
    pub fn count(&self, n: u32) -> u32 {
        (n as f32 * self.layer.density).round() as u32
    }
    pub fn rand(&self, i: u32, lane: u32) -> f32 {
        let h = hash(self.layer.seed ^ i.wrapping_mul(0x9e3779b9) ^ lane.wrapping_mul(0xa511e9b3));
        (h >> 8) as f32 / 16_777_216.
    }
    #[allow(clippy::too_many_arguments)]
    pub fn mark(
        &mut self,
        shape: Shape,
        p: P,
        size: P,
        angle: f32,
        color: Color,
        opacity: f32,
        detail: f32,
        z: f32,
    ) {
        if !opacity.is_finite()
            || opacity <= 0.0001
            || !size.0.is_finite()
            || !size.1.is_finite()
            || size.0 <= 0.
            || size.1 <= 0.
            || !p.0.is_finite()
            || !p.1.is_finite()
            || !angle.is_finite()
            || !detail.is_finite()
            || !z.is_finite()
            || !color.is_finite()
        {
            return;
        }
        let l = self.layer;
        let x = l.offset[0] + l.scale * (p.0 * self.rot.0 - p.1 * self.rot.1);
        let y = l.offset[1] + l.scale * (p.0 * self.rot.1 + p.1 * self.rot.0);
        let z = z * l.scale;
        let rx = size.0 * l.scale;
        let ry = size.1 * l.scale;
        let angle = angle + l.rotation;
        let opacity = opacity.min(1.) * l.opacity;
        if ![x, y, z, rx, ry, angle, opacity]
            .iter()
            .all(|v| v.is_finite())
            || rx <= 0.
            || ry <= 0.
        {
            return;
        }
        if self.marks.len() >= MAX_MARKS {
            self.exhausted = true;
            return;
        }
        self.marks.push(Mark {
            x,
            y,
            z,
            rx,
            ry,
            angle,
            color: color.clamped().tint(l.tint),
            opacity,
            shape,
            detail,
        });
    }
    pub fn dot(&mut self, p: P, r: f32, c: Color, a: f32) {
        self.mark(Shape::Disc, p, (r, r), 0., c, a, 0., 0.)
    }
    pub fn glow(&mut self, p: P, r: f32, c: Color, a: f32) {
        self.mark(Shape::Glow, p, (r, r), 0., c, a, 0., 0.)
    }
    pub fn ring(&mut self, p: P, r: P, w: f32, c: Color, a: f32) {
        self.mark(Shape::Ring, p, r, 0., c, a, w, 0.)
    }
    pub fn line(&mut self, p: P, q: P, w: f32, c: Color, a: f32) {
        let (dx, dy) = (q.0 - p.0, q.1 - p.1);
        self.mark(
            Shape::Stroke,
            ((p.0 + q.0) * 0.5, (p.1 + q.1) * 0.5),
            (dx.hypot(dy) * 0.5 + w * 0.22, w * 0.5),
            dy.atan2(dx),
            c,
            a,
            0.,
            0.,
        );
    }
    pub fn star(&mut self, p: P, r: f32, c: Color, a: f32, angle: f32) {
        self.glow(p, r * 1.8, c, a * 0.55);
        for d in [0., PI * 0.5] {
            self.mark(Shape::Diamond, p, (r, r * 0.09), angle + d, c, a, 0., 0.);
        }
        self.dot(p, r * 0.095, Color::hex(0xffffff), a);
    }
}
