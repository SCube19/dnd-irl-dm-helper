import {
  Skia,
  Canvas,
  Shader,
  Rect,
  Group,
  ImageShader,
  SkImage,
  BlurMask,
  FilterMode,
} from "@shopify/react-native-skia";
import { memo } from "react";
import {
  useSharedValue,
  useDerivedValue,
  useFrameCallback,
} from "react-native-reanimated";
import { Measure } from "../types/common";

const CANVAS_OVERSCAN_SCALE = 1.4;
const FOG_BLUR_RADIUS = 5;

const Fog = Skia.RuntimeEffect.Make(`
uniform float iTime;
uniform float3 iResolution;
uniform shader u_mapTexture;
uniform vec2 u_squareSize;
uniform vec2 u_canvasOffset;

const float PI = 3.14159265;
const float MS_PER_SECOND = 1000.0;
const vec2 HASH_DOT_SEED = vec2(12.9898, 78.233);
const float HASH_SCALE = 43758.5453123;
const int FBM_OCTAVES = 5;
const float FBM_ROTATION_RAD = 0.5;
const vec2 FBM_SHIFT = vec2(100.0);
const float FBM_LACUNARITY = 2.0;
const float FBM_GAIN = 0.5;
const float REVEAL_ALPHA_THRESHOLD = 0.5;
const float BYTE_MAX = 255.0;
const float SHIFT_16 = 65536.0;
const float SHIFT_8 = 256.0;
const float REVEAL_DURATION_SEC = 0.3;
const float TILE_WARP_FREQ = 0.75;
const vec2 WARP_SEED_A = vec2(1.7, 9.2);
const vec2 WARP_SEED_B = vec2(8.3, 2.8);
const float TILE_WARP_STRENGTH = 0.65;
const float BLOWOUT_EPSILON = 0.001;
const float DRIFT_NOISE_FREQ = 3.0;
const float DRIFT_SPEED = 0.4;
const float DRIFT_Y_OFFSET = 5.7;
const float BLOWOUT_DISTORTION_STRENGTH = 0.06;
const float FOG_WARP_SPEED_X = 0.15;
const float FOG_WARP_SPEED_Y = 0.126;
const vec3 FOG_COLOR_TEAL = vec3(0.10, 0.61, 0.66);
const vec3 FOG_COLOR_OLIVE = vec3(0.66, 0.66, 0.49);
const float FOG_COLOR_MIX_SCALE = 4.0;
const vec3 FOG_COLOR_DEEP_BLUE = vec3(0.0, 0.0, 0.16);
const vec3 FOG_COLOR_HIGHLIGHT = vec3(0.66, 1.0, 1.0);
const float DENSITY_QUAD_COEFF = 0.6;
const float DENSITY_LINEAR_COEFF = 0.5;
const float WISP_FINE_FREQ = 14.0;
const float WISP_FINE_SPEED = 0.25;
const float WISP_COARSE_FREQ = 5.0;
const float WISP_COARSE_SPEED = 0.10;
const vec2 WISP_COARSE_OFFSET = vec2(3.1, 7.4);
const float WISP_COARSE_WEIGHT = 0.65;
const float WISP_FINE_WEIGHT = 0.35;
const float BLOWOUT_FEATHER_STRENGTH = 0.55;
const float EDGE_FEATHER_STRENGTH = 0.50;
const float FADE_SMOOTHSTEP_LOW = 0.2;
const float FADE_SMOOTHSTEP_HIGH = 0.8;
const float FOG_BRIGHTNESS_SCALE = 1.3;

// -----------------------------------------------------------
// UTILITY FUNCTIONS: NOISE & FBM
// -----------------------------------------------------------
float random(in vec2 _st) { 
    return fract(sin(dot(_st.xy, HASH_DOT_SEED)) * HASH_SCALE); 
}

float noise(in vec2 _st) {
    vec2 i = floor(_st); vec2 f = fract(_st);
    float a = random(i); float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0)); float d = random(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(in vec2 _st) {
    float v = 0.0; float a = FBM_GAIN;
    mat2 rot = mat2(cos(FBM_ROTATION_RAD), sin(FBM_ROTATION_RAD), -sin(FBM_ROTATION_RAD), cos(FBM_ROTATION_RAD));
    for (int i = 0; i < FBM_OCTAVES; ++i) { 
        v += a * noise(_st); 
        _st = rot * _st * FBM_LACUNARITY + FBM_SHIFT; 
        a *= FBM_GAIN; 
    }
    return v;
}

// -----------------------------------------------------------
// STEP 1: DATA DECODING
// -----------------------------------------------------------
vec2 getRevealData(vec2 coord) {
    half4 sample = u_mapTexture.eval(coord);
    
    if (sample.a < REVEAL_ALPHA_THRESHOLD) {
        return vec2(0.0, 0.0);
    }
    
    float r = floor(sample.r * BYTE_MAX + 0.5);
    float g = floor(sample.g * BYTE_MAX + 0.5);
    float b = floor(sample.b * BYTE_MAX + 0.5);
    
    // Decode 24-bit timestamp from R,G,B only (A is always 1.0).
    float revealTimeMs = (r * SHIFT_16) + (g * SHIFT_8) + b;
    
    float timeDiff = max(0.0, iTime / MS_PER_SECOND - revealTimeMs / MS_PER_SECOND);
    
    float mask = clamp(timeDiff / REVEAL_DURATION_SEC, 0.0, 1.0);
    float blowout = sin(mask * PI);
    
    return vec2(mask, blowout);
}

// -----------------------------------------------------------
// STEP 2: PIXEL MAPPING WITH NOISY FEATHERED EDGES
// -----------------------------------------------------------
vec2 getFeatheredRevealState(vec2 worldCoord) {
    vec2 pos = worldCoord / u_squareSize;
    
    // Organic spatial noise warping on tile coordinates
    vec2 uvNoise = vec2(
        fbm(pos * TILE_WARP_FREQ + WARP_SEED_A),
        fbm(pos * TILE_WARP_FREQ + WARP_SEED_B)
    ) - 0.5;
    
    vec2 warpedPos = pos + uvNoise * TILE_WARP_STRENGTH;
    
    // Identify 4 surrounding tile centers
    vec2 p = warpedPos - vec2(0.5);
    vec2 i0 = floor(p);
    vec2 f = p - i0;
    
    // Smooth cubic Hermite interpolation between tiles
    vec2 smoothF = smoothstep(0.0, 1.0, f);
    
    // Sample exact half-integer texel centers (never corrupts 24-bit integer bits)
    vec2 d00 = getRevealData(vec2(i0.x + 0.5, i0.y + 0.5));
    vec2 d10 = getRevealData(vec2(i0.x + 1.5, i0.y + 0.5));
    vec2 d01 = getRevealData(vec2(i0.x + 0.5, i0.y + 1.5));
    vec2 d11 = getRevealData(vec2(i0.x + 1.5, i0.y + 1.5));
    
    // Bilinearly blend the decoded masks
    float maskTop = mix(d00.x, d10.x, smoothF.x);
    float maskBot = mix(d01.x, d11.x, smoothF.x);
    float blendedMask = mix(maskTop, maskBot, smoothF.y);
    
    // Animation blowout intensity
    float blowTop = max(d00.y, d10.y);
    float blowBot = max(d01.y, d11.y);
    float blendedBlowout = max(blowTop, blowBot);
    
    return vec2(blendedMask, blendedBlowout);
}

// -----------------------------------------------------------
// STEP 3: BLOWOUT — gentle UV drift for fog texture movement
// The wisp effect itself lives in composeFinalPixel (alpha modulation)
// -----------------------------------------------------------
vec2 applyBlowoutDistortion(vec2 st, float blowout) {
    if (blowout <= BLOWOUT_EPSILON) return st;

    float timeS = iTime / MS_PER_SECOND;
    vec2 drift = vec2(
        fbm(st * DRIFT_NOISE_FREQ + timeS * DRIFT_SPEED),
        fbm(st * DRIFT_NOISE_FREQ - timeS * DRIFT_SPEED + DRIFT_Y_OFFSET)
    ) - 0.5;

    return st + drift * BLOWOUT_DISTORTION_STRENGTH * blowout;
}

// -----------------------------------------------------------
// STEP 4: BASE FOG DOMAIN WARPING
// -----------------------------------------------------------
vec4 calculateBaseFog(vec2 st) {
    float timeS = iTime / MS_PER_SECOND;
    vec2 q = vec2(0.0);
    q.x = fbm(st); 
    q.y = fbm(st + vec2(1.0));
    
    vec2 r = vec2(0.0);
    r.x = fbm(st + q + WARP_SEED_A + FOG_WARP_SPEED_X * timeS);
    r.y = fbm(st + q + WARP_SEED_B + FOG_WARP_SPEED_Y * timeS);

    float f_val = fbm(st + r);
    
    vec3 color = mix(FOG_COLOR_TEAL, FOG_COLOR_OLIVE, clamp((f_val * f_val) * FOG_COLOR_MIX_SCALE, 0.0, 1.0));
    color = mix(color, FOG_COLOR_DEEP_BLUE, clamp(length(q), 0.0, 1.0));
    color = mix(color, FOG_COLOR_HIGHLIGHT, clamp(length(r.x), 0.0, 1.0));
    
    float density = (f_val * f_val * f_val + DENSITY_QUAD_COEFF * f_val * f_val + DENSITY_LINEAR_COEFF * f_val);
    
    return vec4(color, density);
}

// -----------------------------------------------------------
// STEP 5: FINAL COMPOSITING WITH WISPY FEATHERED DISSOLVE & EDGES
// -----------------------------------------------------------
vec4 composeFinalPixel(vec2 st, vec3 baseColor, float density, float mask, float blowout) {
    float timeS = iTime / MS_PER_SECOND;

    // --- Wisp noise: two fbm layers at different scales & speeds ---
    float wispFine   = fbm(st * WISP_FINE_FREQ + timeS * WISP_FINE_SPEED);
    float wispCoarse = fbm(st * WISP_COARSE_FREQ - timeS * WISP_COARSE_SPEED + WISP_COARSE_OFFSET);
    float wispNoise = wispCoarse * WISP_COARSE_WEIGHT + wispFine * WISP_FINE_WEIGHT;

    // Edge feathering factor: bell curve peaking at reveal boundaries (mask ~ 0.5)
    float edgeFactor = sin(mask * PI);

    // Active feathering combines blowout (during dissolve) and edgeFactor (at boundary)
    float activeStrength = max(blowout * BLOWOUT_FEATHER_STRENGTH, edgeFactor * EDGE_FEATHER_STRENGTH);

    // Modulate threshold by wispy noise
    float feather = (wispNoise - 0.5) * activeStrength;

    // Noisy mask: each pixel dissolves along wispy tendrils
    float noisyMask = clamp(mask + feather, 0.0, 1.0);

    // Smooth fade on the noisy threshold
    float fade_alpha = 1.0 - smoothstep(FADE_SMOOTHSTEP_LOW, FADE_SMOOTHSTEP_HIGH, noisyMask);

    vec3 finalRGB = density * baseColor * FOG_BRIGHTNESS_SCALE;
    return vec4(finalRGB * fade_alpha, fade_alpha);
}

// -----------------------------------------------------------
// MAIN PIPELINE
// -----------------------------------------------------------
vec4 main(vec2 inp) {
    vec2 st = inp.xy / iResolution.xy;
    vec2 worldCoord = inp + u_canvasOffset;

    vec2 animState = getFeatheredRevealState(worldCoord);
    float mask    = animState.x;
    float blowout = animState.y;

    // Gentle UV drift during dissolve (fog texture moves, not warps)
    vec2 warpedST = applyBlowoutDistortion(st, blowout);

    vec4 fogData   = calculateBaseFog(warpedST);
    vec3 fogColor  = fogData.rgb;
    float fogDensity = fogData.a;

    return composeFinalPixel(st, fogColor, fogDensity, mask, blowout);
}
`);

if (!Fog) throw new Error("Failed to compile FogShader");

export interface FogShaderProps {
  shaderSize: Measure;
  revealTexture: SkImage | null;
  squareSize: Measure;
  fogOpacity?: number;
  getFogEpochNow?: () => number;
}

const FogShader = memo(
  ({
    shaderSize,
    revealTexture,
    squareSize,
    fogOpacity = 1.0,
    getFogEpochNow,
  }: FogShaderProps) => {
    const time = useSharedValue(0);

    useFrameCallback(() => {
      time.value = getFogEpochNow?.() ?? 0;
    });

    const padX = (shaderSize.width * (CANVAS_OVERSCAN_SCALE - 1)) / 2;
    const padY = (shaderSize.height * (CANVAS_OVERSCAN_SCALE - 1)) / 2;

    const uniforms = useDerivedValue(
      () => ({
        iTime: time.value,
        iResolution: [shaderSize.width, shaderSize.height, 0],
        u_squareSize: [squareSize.width, squareSize.height],
        u_canvasOffset: [-padX, -padY],
      }),
      [time, shaderSize, squareSize, padX, padY],
    );

    if (!revealTexture) return null;

    return (
      <Canvas
        style={{
          width: shaderSize.width * CANVAS_OVERSCAN_SCALE,
          height: shaderSize.height * CANVAS_OVERSCAN_SCALE,
          position: "absolute",
          left: -padX,
          top: -padY,
          pointerEvents: "none",
        }}
      >
        <Group opacity={fogOpacity}>
          <Rect
            x={padX}
            y={padY}
            width={shaderSize.width}
            height={shaderSize.height}
          >
            <Shader source={Fog} uniforms={uniforms}>
              <ImageShader
                image={revealTexture}
                sampling={{ filter: FilterMode.Nearest }}
              />
            </Shader>
            <BlurMask blur={FOG_BLUR_RADIUS} style="normal" />
          </Rect>
        </Group>
      </Canvas>
    );
  },
);

export default FogShader;
