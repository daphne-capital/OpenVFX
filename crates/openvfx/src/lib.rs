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
        if !preset.duration.is_finite()
            || preset.duration <= 0.
            || layer.seconds < 0.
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::brush::{fade, smooth};
    use std::f32::consts::FRAC_PI_2;

    fn test_preset(duration: f32, looping: bool, draw: fn(&mut Scene<'_>)) -> Preset {
        Preset {
            id: "test-study",
            title: "Test Study",
            domain: "kinetics",
            description: "Synthetic test preset.",
            duration,
            looping,
            palette: [0xff0000, 0x00ff00, 0x0000ff],
            draw,
        }
    }

    fn approx(a: f32, b: f32) {
        assert!((a - b).abs() <= 1e-5, "expected {a} ≈ {b}");
    }

    #[test]
    fn color_hex_mix_and_easing_handle_bounds_and_nan() {
        let c = Color::hex(0xff_336699);
        approx(c.r, 0x33 as f32 / 255.);
        approx(c.g, 0x66 as f32 / 255.);
        approx(c.b, 0x99 as f32 / 255.);
        assert!(c.is_valid());

        let black = Color::hex(0x000000);
        let white = Color::hex(0xffffff);
        let mid = black.mix(white, 0.5);
        approx(mid.r, 0.5);
        approx(mid.g, 0.5);
        approx(mid.b, 0.5);
        assert_eq!(black.mix(white, -1.), black);
        assert_eq!(black.mix(white, 2.), white);
        assert_eq!(black.mix(white, f32::INFINITY), white);
        assert_eq!(black.mix(white, f32::NEG_INFINITY), black);
        assert_eq!(black.mix(white, f32::NAN), black);

        approx(smooth(-0.5), 0.);
        approx(smooth(0.5), 0.5);
        approx(smooth(1.5), 1.);
        approx(smooth(f32::NAN), 0.);
        approx(fade(f32::NAN), 0.);
    }

    #[test]
    fn layer_validation_rejects_invalid_and_non_finite_parameters() {
        let base = Layer::default();
        assert!(base.is_valid());
        assert!(
            Layer {
                seconds: -10.,
                offset: [-64., 64.],
                scale: 16.,
                density: 0.,
                opacity: 0.,
                ..base
            }
            .is_valid()
        );
        assert!(
            Layer {
                density: 2.,
                opacity: 1.,
                ..base
            }
            .is_valid()
        );

        let invalid = [
            Layer {
                seconds: f32::NAN,
                ..base
            },
            Layer {
                seconds: f32::INFINITY,
                ..base
            },
            Layer {
                rotation: f32::NAN,
                ..base
            },
            Layer {
                rotation: f32::NEG_INFINITY,
                ..base
            },
            Layer {
                offset: [64.1, 0.],
                ..base
            },
            Layer {
                offset: [0., -64.1],
                ..base
            },
            Layer {
                offset: [f32::NAN, 0.],
                ..base
            },
            Layer { scale: 0., ..base },
            Layer { scale: -1., ..base },
            Layer {
                scale: 16.1,
                ..base
            },
            Layer {
                scale: f32::NAN,
                ..base
            },
            Layer {
                density: -0.01,
                ..base
            },
            Layer {
                density: 2.01,
                ..base
            },
            Layer {
                density: f32::NAN,
                ..base
            },
            Layer {
                opacity: -0.01,
                ..base
            },
            Layer {
                opacity: 1.01,
                ..base
            },
            Layer {
                opacity: f32::NAN,
                ..base
            },
            Layer {
                tint: Color {
                    r: -0.1,
                    g: 0.,
                    b: 0.,
                },
                ..base
            },
            Layer {
                tint: Color {
                    r: 0.,
                    g: 1.1,
                    b: 0.,
                },
                ..base
            },
            Layer {
                tint: Color {
                    r: 0.,
                    g: 0.,
                    b: f32::NAN,
                },
                ..base
            },
        ];

        let preset = test_preset(1., false, |s| s.dot((0., 0.), 0.1, s.a, 1.));
        let mut frame = Frame::default();
        for layer in invalid {
            assert!(!layer.is_valid(), "expected invalid layer: {layer:?}");
            assert_eq!(frame.add(&preset, layer), Err(SampleError::InvalidLayer));
        }
        assert!(frame.marks().is_empty());
    }

    #[test]
    fn frame_add_handles_timing_and_deterministic_seeking() {
        let one_shot = test_preset(2., false, |s| {
            let jitter = s.rand(0, 1);
            s.dot((s.t, jitter), 0.2, s.a.mix(s.b, s.t), 1.);
        });
        let looping = test_preset(2., true, one_shot.draw);

        let mut frame = Frame::default();
        assert_eq!(
            frame.add(
                &one_shot,
                Layer {
                    seconds: -0.1,
                    ..Layer::default()
                }
            ),
            Ok(0)
        );
        assert_eq!(
            frame.add(
                &one_shot,
                Layer {
                    seconds: 2.,
                    ..Layer::default()
                }
            ),
            Ok(0)
        );
        assert_eq!(
            frame.add(
                &one_shot,
                Layer {
                    seconds: 0.5,
                    density: 0.,
                    ..Layer::default()
                }
            ),
            Ok(0)
        );
        assert_eq!(
            frame.add(
                &one_shot,
                Layer {
                    seconds: 0.5,
                    opacity: 0.,
                    ..Layer::default()
                }
            ),
            Ok(0)
        );
        for bad_duration in [0., -1., f32::NAN, f32::INFINITY] {
            let bad = test_preset(bad_duration, true, one_shot.draw);
            assert_eq!(frame.add(&bad, Layer::default()), Ok(0));
        }

        // Seeking out of order (2.5 -> 0.5 -> 2.5) must reproduce the exact same frame.
        frame.clear();
        assert_eq!(
            frame.add(
                &looping,
                Layer {
                    seconds: 2.5,
                    seed: 42,
                    ..Layer::default()
                }
            ),
            Ok(1)
        );
        let at_2_5 = frame.marks().to_vec();

        frame.clear();
        assert_eq!(
            frame.add(
                &looping,
                Layer {
                    seconds: 0.5,
                    seed: 42,
                    ..Layer::default()
                }
            ),
            Ok(1)
        );
        let at_0_5 = frame.marks().to_vec();
        assert_eq!(at_2_5, at_0_5);

        frame.clear();
        assert_eq!(
            frame.add(
                &looping,
                Layer {
                    seconds: 2.5,
                    seed: 42,
                    ..Layer::default()
                }
            ),
            Ok(1)
        );
        assert_eq!(frame.marks(), at_2_5.as_slice());
        assert!((0.0..1.0).contains(&frame.marks()[0].y));
    }

    #[test]
    fn scene_transforms_geometry_tint_and_helpers() {
        let preset = test_preset(1., false, |s| {
            s.mark(
                Shape::Ring,
                (1., 0.),
                (0.25, 0.5),
                0.2,
                Color {
                    r: 0.8,
                    g: 0.4,
                    b: 0.2,
                },
                0.5,
                0.15,
                0.3,
            );
            s.line((0., 0.), (3., 4.), 0.2, s.c, 0.8);
            s.star((0., 0.), 0.5, s.b, 1., 0.);
        });

        let mut frame = Frame::default();
        let added = frame
            .add(
                &preset,
                Layer {
                    seconds: 0.2,
                    offset: [1.5, -0.5],
                    scale: 2.,
                    rotation: FRAC_PI_2,
                    opacity: 0.5,
                    tint: Color {
                        r: 0.5,
                        g: 1.,
                        b: 0.25,
                    },
                    ..Layer::default()
                },
            )
            .unwrap();
        // 1 ring + 1 line + 4 marks from star (glow + 2 diamonds + dot)
        assert_eq!(added, 6);

        let m = frame.marks()[0];
        assert_eq!(m.shape, Shape::Ring);
        // (1, 0) rotated +pi/2 clockwise (x right, y down) -> (0, 1), scaled by 2 + offset (1.5, -0.5)
        approx(m.x, 1.5);
        approx(m.y, 1.5);
        approx(m.z, 0.6);
        approx(m.rx, 0.5);
        approx(m.ry, 1.0);
        approx(m.angle, 0.2 + FRAC_PI_2);
        approx(m.color.r, 0.4);
        approx(m.color.g, 0.4);
        approx(m.color.b, 0.05);
        approx(m.opacity, 0.25);
        approx(m.detail, 0.15);

        let stroke = frame.marks()[1];
        assert_eq!(stroke.shape, Shape::Stroke);
        // Line length 5 -> half-length 2.5 + 0.2 * 0.22 = 2.544, scaled by 2 = 5.088
        approx(stroke.rx, 5.088);
        approx(stroke.ry, 0.2);
    }

    #[test]
    fn scene_mark_drops_non_finite_invisible_and_overflowing_values() {
        let bad_marks = test_preset(1., false, |s| {
            let ok = Color::hex(0xffffff);
            // Non-finite opacity must not turn into opaque 1.0 via f32::min
            s.dot((0., 0.), 0.2, ok, f32::NAN);
            s.dot((0., 0.), 0.2, ok, f32::INFINITY);
            s.dot((0., 0.), 0.2, ok, f32::NEG_INFINITY);
            s.dot((0., 0.), 0.2, ok, 0.0001);
            // Non-finite or non-positive sizes
            s.mark(Shape::Disc, (0., 0.), (f32::NAN, 0.2), 0., ok, 1., 0., 0.);
            s.mark(
                Shape::Disc,
                (0., 0.),
                (0.2, f32::INFINITY),
                0.,
                ok,
                1.,
                0.,
                0.,
            );
            s.dot((0., 0.), 0., ok, 1.);
            s.dot((0., 0.), -0.5, ok, 1.);
            // Non-finite coordinates, angle, detail, z, or color
            s.dot((f32::NAN, 0.), 0.2, ok, 1.);
            s.mark(Shape::Disc, (0., 0.), (0.2, 0.2), f32::NAN, ok, 1., 0., 0.);
            s.mark(
                Shape::Ring,
                (0., 0.),
                (0.2, 0.2),
                0.,
                ok,
                1.,
                f32::INFINITY,
                0.,
            );
            s.mark(
                Shape::Disc,
                (0., 0.),
                (0.2, 0.2),
                0.,
                ok,
                1.,
                0.,
                f32::NEG_INFINITY,
            );
            s.dot(
                (0., 0.),
                0.2,
                Color {
                    r: f32::NAN,
                    g: 0.5,
                    b: 0.5,
                },
                1.,
            );
            // Finite coordinate that overflows to infinity when multiplied by layer.scale
            s.dot((f32::MAX, 0.), 0.2, ok, 1.);
            // Finite out-of-range color is clamped into unit sRGB
            s.dot(
                (0., 0.),
                0.2,
                Color {
                    r: 1.5,
                    g: -0.2,
                    b: 0.5,
                },
                1.5,
            );
        });

        let mut frame = Frame::default();
        let count = frame
            .add(
                &bad_marks,
                Layer {
                    scale: 2.,
                    ..Layer::default()
                },
            )
            .unwrap();
        assert_eq!(count, 1);
        let mark = frame.marks()[0];
        assert!(mark.color.is_valid());
        approx(mark.color.r, 1.);
        approx(mark.color.g, 0.);
        approx(mark.color.b, 0.5);
        approx(mark.opacity, 1.);
    }

    #[test]
    fn frame_capacity_rolls_back_only_overflowing_layer() {
        let base_layer = test_preset(1., false, |s| {
            for i in 0..4 {
                s.dot((i as f32 * 0.1, 0.), 0.1, s.a, 1.);
            }
        });
        let exact_fill = test_preset(1., false, |s| {
            for _ in 0..(MAX_MARKS - 4) {
                s.dot((0., 0.), 0.1, s.b, 1.);
            }
            // Ignored marks after reaching MAX_MARKS must not trigger Capacity.
            s.dot((0., 0.), 0., s.b, 1.);
            s.dot((0., 0.), 0.1, s.b, f32::NAN);
        });
        let overflow = test_preset(1., false, |s| {
            for _ in 0..(MAX_MARKS - 3) {
                s.dot((0., 0.), 0.1, s.c, 1.);
            }
        });

        let mut frame = Frame::default();
        assert_eq!(frame.add(&base_layer, Layer::default()), Ok(4));
        let snapshot = frame.marks().to_vec();

        assert_eq!(
            frame.add(&overflow, Layer::default()),
            Err(SampleError::Capacity)
        );
        assert_eq!(frame.marks(), snapshot.as_slice());

        assert_eq!(frame.add(&exact_fill, Layer::default()), Ok(MAX_MARKS - 4));
        assert_eq!(frame.marks().len(), MAX_MARKS);
    }

    #[test]
    fn public_registry_and_error_display_behave_as_documented() {
        assert!(PRESETS.is_empty());
        assert!(preset("last-drop-on-the-tap").is_none());
        assert!(!SampleError::InvalidLayer.to_string().is_empty());
        assert!(!SampleError::Capacity.to_string().is_empty());
    }
}
