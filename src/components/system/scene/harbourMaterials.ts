/**
 * Harbour materials.
 *
 * Everything the harbour is made of is drawn by the shaders in this file:
 * no textures, no lights and no shadow maps, so there is nothing to
 * download beyond the code and the cost on a phone is a handful of draw
 * calls. The sky is a function rather than an image, which is what lets the
 * glass and the water reflect the same sky the camera sees.
 */

import * as THREE from "three";

/** Upper bound on storeys, for the uniform arrays. */
export const MAX_STOREYS = 32;

/** Colours of the harbour. Linear values are derived by `THREE.Color`. */
export const HARBOUR = {
  warm: "#ffcf94",
  gold: "#ffb454",
  blue: "#6cc4ff",
  haze: "#1c3a56",
} as const;

/** The sky as a function of direction. Shared by sky, glass and water. */
const SKY = /* glsl */ `
  vec3 skyColor(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 zenith = vec3(0.0012, 0.0030, 0.0105);
    vec3 upper  = vec3(0.0035, 0.0120, 0.0340);
    vec3 low    = vec3(0.0130, 0.0480, 0.0860);
    vec3 col = mix(low, upper, smoothstep(0.0, 0.16, h));
    col = mix(col, zenith, smoothstep(0.10, 0.60, h));
    // Afterglow, low on the far shore behind the lighthouse.
    vec2 flat2 = normalize(d.xz + vec2(1e-5));
    float side = max(dot(flat2, normalize(vec2(-0.42, -0.91))), 0.0);
    col += vec3(0.95, 0.38, 0.10) * pow(side, 18.0) * exp(-h * 20.0) * 0.30;
    col += vec3(0.24, 0.10, 0.11) * pow(side, 6.0) * exp(-h * 10.0) * 0.10;
    return col;
  }
`;

const HASH = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
`;

/** Tone mapping and colour space, applied only when drawing to the screen. */
const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/** A dome with a gradient, an afterglow and stars. */
export function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime;
      ${HASH}
      ${SKY}
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = skyColor(d);
        // Below the horizon is what the water is laid over: deep, not sky.
        col = mix(vec3(0.0008, 0.0035, 0.0075), col, smoothstep(-0.015, 0.0, d.y));
        // Stars: one possible star per cell, most cells empty.
        vec2 sph = vec2(atan(d.x, d.z) * 42.0, asin(clamp(d.y, -1.0, 1.0)) * 60.0);
        vec2 cell = floor(sph);
        float pick = hash(cell);
        vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.7 + 0.15;
        float dist = length(fract(sph) - off);
        float star = smoothstep(0.075, 0.0, dist) * step(0.86, pick);
        float twinkle = 0.72 + 0.28 * sin(uTime * (0.6 + pick * 1.4) + pick * 40.0);
        col += vec3(0.75, 0.85, 1.0) * star * twinkle * smoothstep(0.06, 0.4, d.y)
             * (0.25 + 0.75 * hash(cell + 11.0));
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT}
        // A little noise, so the slow gradient does not show as bands.
        gl_FragColor.rgb += (hash(gl_FragCoord.xy * 0.713) - 0.5) / 160.0 * (gl_FragColor.rgb + 0.15);
      }
    `,
  });
}

/**
 * Buildings: metal frames, and rooms behind glass.
 *
 * The rooms are not modelled. Each pane works out where the line of sight
 * would hit the walls of a small box behind it and shades that point, which
 * gives real depth as the camera moves for the price of a few divisions.
 *
 * @param mirrored - Draws the reflection: the same buildings, upside down
 *   under the water, dimmer the deeper they go and rippled across.
 */
export function facadeMaterial(mirrored: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    
    uniforms: {
      uTime: { value: 0 },
      /** Per storey: 0 asleep, 1 at rest, above 1 being looked at. */
      uGlow: { value: new Float32Array(MAX_STOREYS) },
      uWarm: { value: new THREE.Color(HARBOUR.warm) },
      uGold: { value: new THREE.Color(HARBOUR.gold) },
      uBlue: { value: new THREE.Color(HARBOUR.blue) },
      uHaze: { value: new THREE.Color(HARBOUR.haze) },
      uMirrored: { value: mirrored ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aWall;
      attribute vec2 aSize;
      attribute vec4 aMeta;
      uniform float uGlow[${MAX_STOREYS}];
      varying vec2 vWall;
      varying vec2 vSize;
      varying vec4 vMeta;
      varying vec3 vNormalW;
      varying vec3 vUpW;
      varying vec3 vWorld;
      varying float vGlow;
      void main() {
        vWall = aWall;
        vSize = aSize;
        vMeta = aMeta;
        vGlow = uGlow[int(aMeta.x + 0.5)];
        mat3 m = mat3(modelMatrix);
        vNormalW = m * normal;
        vUpW = m * vec3(0.0, 1.0, 0.0);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vWall;
      varying vec2 vSize;
      varying vec4 vMeta;
      varying vec3 vNormalW;
      varying vec3 vUpW;
      varying vec3 vWorld;
      varying float vGlow;
      uniform float uTime;
      uniform float uMirrored;
      uniform vec3 uWarm;
      uniform vec3 uGold;
      uniform vec3 uBlue;
      uniform vec3 uHaze;
      ${HASH}
      ${SKY}

      /** Colour of a room seen through a pane. */
      vec3 room(vec2 at, vec2 size, vec3 ray, vec2 id, vec3 light) {
        const float depth = 1.15;
        vec3 inv = 1.0 / max(abs(ray), vec3(1e-3));
        float tx = (ray.x > 0.0 ? size.x - at.x : at.x) * inv.x;
        float ty = (ray.y > 0.0 ? size.y - at.y : at.y) * inv.y;
        float tz = depth * inv.z;
        float t = min(tx, min(ty, tz));
        vec3 hit = vec3(at, 0.0) + ray * t;
        float deep = 1.0 - 0.45 * hit.z / depth;
        if (t == ty) {
          if (ray.y > 0.0) {
            // Ceiling, with a strip light.
            float strip = smoothstep(0.16, 0.05, abs(hit.x / size.x - 0.5));
            return light * (0.42 + 1.5 * strip) * deep;
          }
          return light * 0.20 * deep;
        }
        if (t == tz) {
          // Back wall, with shelves or desks as a darker lower part.
          float unit = floor(clamp(hit.x / size.x, 0.0, 0.999) * 5.0);
          float top = 0.22 + 0.36 * hash(id + unit * 1.7);
          float shade = hit.y / size.y < top ? 0.30 : 0.74;
          return light * shade * deep;
        }
        return light * 0.46 * deep;
      }

      void main() {
        vec3 n = normalize(vNormalW);
        vec3 toEye = normalize(cameraPosition - vWorld);
        float bays = floor(vMeta.y + 0.5);
        float storey = floor(vMeta.x + 0.5);
        vec3 trim = mix(uBlue, uGold, vMeta.z);

        vec3 mirrorDir = reflect(-toEye, n);
        mirrorDir.y = abs(mirrorDir.y);
        vec3 sky = skyColor(normalize(mirrorDir));
        float facing = clamp(dot(n, toEye), 0.0, 1.0);
        float fresnel = 0.05 + 0.75 * pow(1.0 - facing, 4.0);

        // Metal: cool light from above, afterglow from the far shore.
        float up = clamp(n.y, 0.0, 1.0);
        float glowSide = clamp(dot(n, normalize(vec3(-0.42, 0.1, -0.91))), 0.0, 1.0);
        float moon = clamp(dot(n, normalize(vec3(0.55, 0.55, 0.62))), 0.0, 1.0);
        vec3 metal = vec3(0.0060, 0.0095, 0.0150)
          + vec3(0.0150, 0.0260, 0.0420) * moon
          + vec3(0.0300, 0.0110, 0.0050) * glowSide
          + vec3(0.0060, 0.0110, 0.0190) * up
          + sky * 0.12;

        vec3 col = metal;

        if (bays < -1.5) {
          // The lit edge of a slab.
          col = trim * (0.25 + 1.5 * min(vGlow, 1.0) + 2.2 * max(vGlow - 1.0, 0.0));
        } else if (bays > -0.5) {
          // On a wall seen edge-on, antialiasing can sample far outside the
          // wall. Unclamped, that made one pixel endlessly bright and bloom
          // turned it into a flash.
          vec2 at = clamp(vWall, vec2(0.0), vSize);
          at.x += uMirrored * sin(vWorld.y * 11.0 + uTime * 1.7) * 0.022
                * clamp(-vWorld.y, 0.0, 2.0);

          bool lit = bays > 0.5;
          float edge = 0.11;
          float head = 0.13;
          float count = lit ? bays : max(1.0, floor(vSize.x / 1.1));
          float bayWidth = (vSize.x - edge * 2.0) / count;
          float x = at.x - edge;
          float bay = clamp(floor(x / bayWidth), 0.0, count - 1.0);
          float bx = x - bay * bayWidth;
          float pier = 0.055;
          float openW = bayWidth - pier * 2.0;
          float openH = vSize.y - head * 2.0;
          vec2 q = vec2(bx - pier, at.y - head);

          if (q.x > 0.0 && q.x < openW && q.y > 0.0 && q.y < openH
              && at.x > edge && at.x < vSize.x - edge) {
            float rows = max(1.0, floor(openH / 0.62 + 0.5));
            float cols = max(1.0, floor(openW / 0.34 + 0.5));
            vec2 roomSize = vec2(openW, openH / rows);
            float row = floor(q.y / roomSize.y);
            vec2 id = vec2(bay + storey * 7.0 + (lit ? 0.0 : 61.0), row);

            // Frames between panes. Width follows the pixel, so distant
            // windows do not shimmer.
            vec2 grid = vec2(q.x / (openW / cols), q.y / roomSize.y);
            vec2 px = fwidth(grid);
            vec2 g = abs(fract(grid - 0.5) - 0.5);
            vec2 w = vec2(0.045, 0.040);
            vec2 line = smoothstep(w + px, w, g) * clamp(w * 2.0 / max(px, 1e-4), 0.0, 1.0);
            float frame = max(line.x, line.y);

            vec3 t = normalize(cross(vUpW * (1.0 - 2.0 * uMirrored), n));
            vec3 look = -toEye;
            vec3 ray = vec3(dot(look, t), dot(look, vUpW), max(dot(look, -n), 0.05));
            vec2 local = vec2(q.x, q.y - row * roomSize.y);

            float seed = hash(id + 0.37);
            vec3 tone = mix(uWarm, uBlue, vMeta.w * 0.92);
            tone *= 0.72 + 0.5 * seed;
            float rest = lit ? 0.62 + 0.38 * seed : 0.0;
            float level = lit
              ? rest * min(vGlow, 1.0) + 1.15 * max(vGlow - 1.0, 0.0)
              : 0.035 + 0.05 * step(0.6, seed) * min(vGlow, 1.0)
                + 0.16 * max(vGlow - 1.0, 0.0);
            vec3 inside = room(local, roomSize, ray, id, tone) * level * 1.35;

            vec3 glass = inside * (1.0 - fresnel * 0.7) + sky * fresnel * 1.5;
            col = mix(glass, metal * 0.8, frame);
          }

          // A little of the slab light falls on the wall under it.
          float wash = exp(-(vSize.y - at.y) * 7.0);
          col += trim * wash * 0.10 * vGlow;
        }

        // Ground contact: darker near the quay.
        col *= mix(0.55, 1.0, smoothstep(0.1, 1.2, abs(vWorld.y)));

        if (uMirrored > 0.5) {
          col *= 0.85 * exp(min(vWorld.y, 0.0) * 0.13);
        }

        float haze = 1.0 - exp(-pow(length(cameraPosition - vWorld) * 0.0085, 2.0));
        col = clamp(mix(col, uHaze * 0.35, haze), 0.0, 8.0);

        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT}
      }
    `,
  });
}

/**
 * The sea. Partly transparent, so the mirrored harbour underneath shows
 * through it as a reflection, more so at a glancing angle.
 */
export function waterMaterial(quayRadius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRadius: { value: quayRadius },
      uLantern: { value: 0 },
      uGold: { value: new THREE.Color(HARBOUR.gold) },
      uBlue: { value: new THREE.Color(HARBOUR.blue) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform float uTime;
      uniform float uRadius;
      uniform vec3 uBlue;
      ${HASH}
      ${SKY}
      float swell(vec2 p) {
        float a = noise(p * vec2(0.8, 2.1) + vec2(uTime * 0.26, uTime * 0.17));
        float b = noise(p * vec2(2.3, 5.2) - vec2(uTime * 0.38, uTime * 0.14));
        return a * 0.6 + b * 0.4;
      }
      void main() {
        float r = length(vWorld.xz);
        if (r < uRadius - 0.05) discard;
        vec3 toEye = cameraPosition - vWorld;
        float dist = length(toEye);
        toEye /= dist;

        float calm = exp(-dist * 0.018);
        vec2 p = vWorld.xz;
        float e = 0.12;
        float h0 = swell(p);
        vec2 slope = vec2(swell(p + vec2(e, 0.0)) - h0, swell(p + vec2(0.0, e)) - h0) / e;
        vec3 n = normalize(vec3(-slope.x * 0.16 * calm, 1.0, -slope.y * 0.16 * calm));

        float facing = clamp(dot(n, toEye), 0.0, 1.0);
        float fresnel = 0.03 + 0.97 * pow(1.0 - facing, 4.0);
        vec3 bounce = reflect(-toEye, n);
        bounce.y = abs(bounce.y);
        vec3 col = vec3(0.0008, 0.0040, 0.0085);
        col += skyColor(normalize(bounce)) * fresnel * 0.95;

        // Light spilling off the edge of the quay.
        float shore = exp(-(r - uRadius) * 1.1);
        col += uBlue * shore * 0.10 * (0.6 + 0.8 * h0);

        // How much of the mirrored harbour shows through.
        float see = clamp(0.10 + 1.05 * pow(1.0 - toEye.y, 3.0), 0.0, 0.78);
        see *= 0.55 + 0.75 * smoothstep(0.30, 0.62, h0);
        see *= smoothstep(34.0, 16.0, r);
        float alpha = 1.0 - clamp(see, 0.0, 0.86);

        gl_FragColor = vec4(col, alpha);
        ${OUTPUT}
      }
    `,
  });
}

/** The quay: polished stone, lit by the buildings standing on it. */
export function quayMaterial(
  radius: number,
  sites: readonly { x: number; z: number; reach: number; gold: boolean }[]
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uRadius: { value: radius },
      uSites: {
        value: sites.map(
          (site) => new THREE.Vector4(site.x, site.z, site.reach, site.gold ? 1 : 0)
        ),
      },
      /** Per building: how awake it is. */
      uAwake: { value: new Float32Array(sites.length) },
      uGold: { value: new THREE.Color(HARBOUR.gold) },
      uBlue: { value: new THREE.Color(HARBOUR.blue) },
      uWarm: { value: new THREE.Color(HARBOUR.warm) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      #define SITES ${sites.length}
      varying vec3 vWorld;
      uniform float uRadius;
      uniform float uTime;
      uniform vec4 uSites[SITES];
      uniform float uAwake[SITES];
      uniform vec3 uGold;
      uniform vec3 uBlue;
      uniform vec3 uWarm;
      ${HASH}
      ${SKY}
      float segment(vec2 p, vec2 a, vec2 b, out float along) {
        vec2 ab = b - a;
        along = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
        return length(p - a - ab * along);
      }
      void main() {
        vec2 p = vWorld.xz;
        float r = length(p);
        vec3 toEye = normalize(cameraPosition - vWorld);
        float px = fwidth(r);

        // Paving.
        vec2 tile = p * 0.9;
        vec2 tpx = fwidth(tile);
        vec2 g = abs(fract(tile) - 0.5);
        float joint = 1.0 - smoothstep(0.0, 0.02 + max(tpx.x, tpx.y), 0.5 - max(g.x, g.y));
        float tone = 0.8 + 0.4 * hash(floor(tile));
        vec3 col = vec3(0.010, 0.016, 0.026) * tone * (1.0 - 0.35 * joint);

        vec3 bounce = reflect(-toEye, vec3(0.0, 1.0, 0.0));
        float fresnel = pow(1.0 - toEye.y, 4.0);
        col += skyColor(bounce) * (0.10 + 0.55 * fresnel);

        // Light from each building, and the lit line that leads to it.
        for (int i = 0; i < SITES; i++) {
          vec4 site = uSites[i];
          float awake = uAwake[i];
          vec3 hue = mix(uBlue, uGold, site.w);
          float d = length(p - site.xy);
          float pool = exp(-pow(max(d - site.z * 0.5, 0.0) * 0.62, 1.3));
          col += mix(uWarm, hue, 0.35) * pool * 0.085 * awake * tone;

          if (i > 0) {
            float along;
            vec2 from = uSites[0].xy + vec2(0.0, 0.2);
            float line = segment(p, from, site.xy, along);
            float w = 0.028;
            float ink = 1.0 - smoothstep(w, w + px * 1.4, line);
            float run = 0.55 + 0.45 * sin(along * 26.0 - uTime * 2.4);
            col += hue * ink * (0.10 + 0.75 * max(awake - 1.0, 0.0) * run);
          }
        }

        // Rim lights.
        float rim = 1.0 - smoothstep(0.035, 0.035 + px * 1.5, abs(r - uRadius + 0.32));
        col += uBlue * rim * 0.42;

        // Leave some of the mirrored buildings showing in the polish.
        float alpha = mix(0.97, 0.80, clamp(fresnel * 1.6, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        ${OUTPUT}
      }
    `,
  });
}

/** Far shore: silhouettes only, sinking into the haze at the waterline. */
export function shoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      ${SKY}
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        vec3 haze = skyColor(normalize(vec3(dir.x, 0.02, dir.z)));
        float height = clamp(abs(vWorld.y) / 7.0, 0.0, 1.0);
        vec3 col = mix(haze * 0.55, vec3(0.0020, 0.0050, 0.0100), 0.45 + 0.5 * height);
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT}
      }
    `,
  });
}

/** The lighthouse beam: a cone of light, brightest at the lantern. */
export function beamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color("#ffe2b0") },
      uPower: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      void main() {
        vAlong = uv.y;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      uniform vec3 uColor;
      uniform float uPower;
      void main() {
        vec3 toEye = cameraPosition - vWorld;
        float away = length(toEye);
        float soft = pow(abs(dot(normalize(vNormalW), toEye / away)), 2.2);
        float along = clamp(vAlong, 0.0, 1.0);
        float fade = pow(along, 3.0) + 0.10 * along;
        // When the beam sweeps past the camera it is all around it, and would
        // white out the view. It thins to nothing before it gets that close.
        fade *= smoothstep(9.0, 26.0, away);
        gl_FragColor = vec4(uColor * soft * fade * uPower * 0.20, 1.0);
        ${OUTPUT}
      }
    `,
  });
}

/** A soft round glow that always faces the camera. */
export function glowMaterial(color: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPower: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy * 2.0;
        vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float scale = length(modelMatrix[0].xyz);
        centre.xy += position.xy * scale;
        gl_Position = projectionMatrix * centre;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform vec3 uColor;
      uniform float uPower;
      void main() {
        float d = length(vAt);
        float core = exp(-d * d * 26.0);
        float halo = pow(max(1.0 - d, 0.0), 2.6);
        gl_FragColor = vec4(uColor * (core * 1.4 + halo * 0.42) * uPower, 1.0);
        ${OUTPUT}
      }
    `,
  });
}

/** A ring of signal leaving the shop assistant's mast. */
export function signalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(HARBOUR.gold) },
      uTime: { value: 0 },
      uPower: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy * 2.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uPower;
      void main() {
        float d = length(vAt);
        float sum = 0.0;
        for (int i = 0; i < 3; i++) {
          float at = fract(uTime * 0.22 + float(i) / 3.0);
          sum += smoothstep(0.035, 0.0, abs(d - at)) * (1.0 - at) * smoothstep(0.0, 0.12, at);
        }
        gl_FragColor = vec4(uColor * sum * uPower * 0.55, 1.0);
        ${OUTPUT}
      }
    `,
  });
}
