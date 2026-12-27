//! Zero-dependency Rust WebAssembly biomechanics engine for Saitama Project.
//! Performs 3D/2D joint angle math, vertical/horizontal inclinations, and
//! in-place One-Euro adaptive low-pass smoothing across all 33 BlazePose landmarks.

const NUM_LANDMARKS: usize = 33;
const PI: f32 = core::f32::consts::PI;

#[derive(Clone, Copy)]
struct OneEuro1D {
    has_prev: bool,
    prev_val: f32,
    prev_deriv: f32,
    prev_time_sec: f32,
}

impl OneEuro1D {
    const fn new() -> Self {
        Self {
            has_prev: false,
            prev_val: 0.0,
            prev_deriv: 0.0,
            prev_time_sec: 0.0,
        }
    }

    fn reset(&mut self) {
        self.has_prev = false;
        self.prev_val = 0.0;
        self.prev_deriv = 0.0;
        self.prev_time_sec = 0.0;
    }

    fn alpha(cutoff_hz: f32, dt_sec: f32) -> f32 {
        let tau = 1.0 / (2.0 * PI * cutoff_hz);
        1.0 / (1.0 + tau / dt_sec.max(1e-5))
    }

    fn filter(&mut self, value: f32, timestamp_ms: f32, min_cutoff: f32, beta: f32, d_cutoff: f32) -> f32 {
        let t_sec = timestamp_ms * 0.001;
        if !self.has_prev {
            self.has_prev = true;
            self.prev_val = value;
            self.prev_deriv = 0.0;
            self.prev_time_sec = t_sec;
            return value;
        }
        let dt = t_sec - self.prev_time_sec;
        if dt <= 0.0 {
            return self.prev_val;
        }
        if dt > 0.35 {
            self.prev_val = value;
            self.prev_deriv = 0.0;
            self.prev_time_sec = t_sec;
            return value;
        }

        let raw_deriv = (value - self.prev_val) / dt;
        let d_alpha = Self::alpha(d_cutoff, dt);
        let smoothed_deriv = d_alpha * raw_deriv + (1.0 - d_alpha) * self.prev_deriv;
        let cutoff = min_cutoff + beta * smoothed_deriv.abs();
        let a = Self::alpha(cutoff, dt);
        let filtered = a * value + (1.0 - a) * self.prev_val;

        self.prev_val = filtered;
        self.prev_deriv = smoothed_deriv;
        self.prev_time_sec = t_sec;
        filtered
    }
}

// Shared static buffers for zero-copy JS <-> WASM interop:
// 33 landmarks * 4 floats (x, y, z, visibility) = 132 f32s
static mut LM_BUFFER: [f32; NUM_LANDMARKS * 4] = [0.0; NUM_LANDMARKS * 4];
static mut FILTERS_X: [OneEuro1D; NUM_LANDMARKS] = [OneEuro1D::new(); NUM_LANDMARKS];
static mut FILTERS_Y: [OneEuro1D; NUM_LANDMARKS] = [OneEuro1D::new(); NUM_LANDMARKS];
static mut FILTERS_Z: [OneEuro1D; NUM_LANDMARKS] = [OneEuro1D::new(); NUM_LANDMARKS];

/// Returns pointer to the shared 33x4 f32 landmark buffer (x, y, z, visibility).
#[no_mangle]
pub extern "C" fn landmark_buffer_ptr() -> *mut f32 {
    core::ptr::addr_of_mut!(LM_BUFFER) as *mut f32
}

/// Resets all One-Euro filter state.
#[no_mangle]
pub extern "C" fn reset_smoother() {
    unsafe {
        let fx = &mut *core::ptr::addr_of_mut!(FILTERS_X);
        let fy = &mut *core::ptr::addr_of_mut!(FILTERS_Y);
        let fz = &mut *core::ptr::addr_of_mut!(FILTERS_Z);
        for i in 0..NUM_LANDMARKS {
            fx[i].reset();
            fy[i].reset();
            fz[i].reset();
        }
    }
}

/// Smooths all 33 landmarks in LM_BUFFER in-place using adaptive One-Euro filtering.
#[no_mangle]
pub extern "C" fn smooth_landmarks_inplace(timestamp_ms: f32, min_cutoff: f32, beta: f32, d_cutoff: f32) {
    unsafe {
        let buf = &mut *core::ptr::addr_of_mut!(LM_BUFFER);
        let fx = &mut *core::ptr::addr_of_mut!(FILTERS_X);
        let fy = &mut *core::ptr::addr_of_mut!(FILTERS_Y);
        let fz = &mut *core::ptr::addr_of_mut!(FILTERS_Z);
        for i in 0..NUM_LANDMARKS {
            let base = i * 4;
            let vis = buf[base + 3];
            if vis < 0.35 {
                fx[i].reset();
                fy[i].reset();
                fz[i].reset();
                continue;
            }
            buf[base] = fx[i].filter(buf[base], timestamp_ms, min_cutoff, beta, d_cutoff);
            buf[base + 1] = fy[i].filter(buf[base + 1], timestamp_ms, min_cutoff, beta, d_cutoff);
            buf[base + 2] = fz[i].filter(buf[base + 2], timestamp_ms, min_cutoff, beta, d_cutoff);
        }
    }
}

/// Interior 3D joint angle at vertex B in degrees [0, 180].
/// Perspective-invariant when called on MediaPipe worldLandmarks (metric meters).
#[no_mangle]
pub extern "C" fn angle_3d(
    ax: f32, ay: f32, az: f32,
    bx: f32, by: f32, bz: f32,
    cx: f32, cy: f32, cz: f32,
) -> f32 {
    let v1x = ax - bx;
    let v1y = ay - by;
    let v1z = az - bz;
    let v2x = cx - bx;
    let v2y = cy - by;
    let v2z = cz - bz;

    let mag1 = (v1x * v1x + v1y * v1y + v1z * v1z).sqrt();
    let mag2 = (v2x * v2x + v2y * v2y + v2z * v2z).sqrt();
    if mag1 < 1e-6 || mag2 < 1e-6 {
        return 180.0;
    }
    let dot = v1x * v2x + v1y * v2y + v1z * v2z;
    let cos = (dot / (mag1 * mag2)).clamp(-1.0, 1.0);
    cos.acos() * (180.0 / PI)
}

/// Interior 2D joint angle at vertex B in degrees [0, 180].
#[no_mangle]
pub extern "C" fn angle_2d(
    ax: f32, ay: f32,
    bx: f32, by: f32,
    cx: f32, cy: f32,
) -> f32 {
    angle_3d(ax, ay, 0.0, bx, by, 0.0, cx, cy, 0.0)
}

/// Unsigned inclination in degrees [0, 180] between segment (lower -> upper) and upward vertical (0, -1, 0).
#[no_mangle]
pub extern "C" fn angle_from_vertical_3d(
    ux: f32, uy: f32, uz: f32,
    lx: f32, ly: f32, lz: f32,
) -> f32 {
    let dx = ux - lx;
    let dy = uy - ly;
    let dz = uz - lz;
    let mag = (dx * dx + dy * dy + dz * dz).sqrt();
    if mag < 1e-6 {
        return 0.0;
    }
    let cos = (-dy / mag).clamp(-1.0, 1.0);
    cos.acos() * (180.0 / PI)
}

/// Acute inclination in degrees [0, 90] relative to horizontal XZ plane.
#[no_mangle]
pub extern "C" fn angle_from_horizontal_3d(
    ax: f32, ay: f32, az: f32,
    bx: f32, by: f32, bz: f32,
) -> f32 {
    let dx = bx - ax;
    let dy = (by - ay).abs();
    let dz = bz - az;
    let horiz = (dx * dx + dz * dz).sqrt();
    if horiz < 1e-6 && dy < 1e-6 {
        return 0.0;
    }
    dy.atan2(horiz) * (180.0 / PI)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_exact_3d_joint_angles() {
        // 90 deg right angle in 3D oblique plane
        let a90 = angle_3d(0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.70710677, 0.0, 0.70710677);
        assert!((a90 - 90.0).abs() < 0.05, "expected 90, got {a90}");

        // Straight 180 deg leg
        let a180 = angle_3d(0.0, -1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);
        assert!((a180 - 180.0).abs() < 0.05, "expected 180, got {a180}");
    }

    #[test]
    fn computes_3d_trunk_lean_and_horizontal() {
        // Upright torso
        let upright = angle_from_vertical_3d(0.0, -0.5, 0.0, 0.0, 0.0, 0.0);
        assert!(upright.abs() < 0.05);

        // 45 deg lean in oblique 3D direction
        let lean45 = angle_from_vertical_3d(0.3535534, -0.5, 0.3535534, 0.0, 0.0, 0.0);
        assert!((lean45 - 45.0).abs() < 0.1, "expected 45, got {lean45}");

        // Horizontal plank
        let flat = angle_from_horizontal_3d(0.0, 0.0, 0.0, 1.0, 0.0, 0.5);
        assert!(flat.abs() < 0.05);
    }

    #[test]
    fn one_euro_smoother_dampens_static_noise() {
        reset_smoother();
        let ptr = landmark_buffer_ptr();
        let mut last_x = 0.0;
        for i in 0..30 {
            let jitter = if i % 2 == 0 { 0.503 } else { 0.497 };
            unsafe {
                *ptr = jitter;
                *ptr.add(1) = 0.5;
                *ptr.add(2) = 0.0;
                *ptr.add(3) = 0.95;
            }
            smooth_landmarks_inplace((i * 33) as f32, 1.2, 0.04, 1.0);
            unsafe {
                last_x = *ptr;
            }
        }
        assert!((last_x - 0.5).abs() < 0.0025, "jitter not dampened: {last_x}");
    }
}
