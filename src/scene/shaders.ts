import * as THREE from 'three';

/**
 * Shared GLSL helper for Gothic pointed arch and segmental arch aperture masking.
 * Mirrors `isInsideWindowArch` in src/scene/optics.ts.
 */
const ARCH_MASK_GLSL = /* glsl */ `
float windowArchMask(vec2 uv, float archStyle) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  float edgeX = smoothstep(0.0, 0.015, uv.x) * smoothstep(1.0, 0.985, uv.x);
  float edgeBottom = smoothstep(0.0, 0.012, uv.y);
  float dx = abs(uv.x - 0.5) * 2.0;

  if (archStyle > 0.5) {
    // Segmental broad top arch (Ref 1 style)
    if (uv.y <= 0.78) return edgeX * edgeBottom;
    float ay = (uv.y - 0.78) / 0.22;
    float maxY = sqrt(max(0.0, 1.0 - dx * dx * 0.90));
    return edgeX * smoothstep(maxY + 0.025, maxY - 0.02, ay);
  }

  // Gothic pointed arch (Ref 2 style)
  float spring = 0.64;
  if (uv.y <= spring) return edgeX * edgeBottom;
  float ny = (uv.y - spring) / (1.0 - spring);
  float maxY = sqrt(max(0.0, 1.0 - pow((dx + 0.35) / 1.35, 2.0) + pow(0.35 / 1.35, 2.0) * (1.0 - dx)));
  float gothicBound = max(0.0, 1.0 - pow(dx, 1.55));
  float limitY = maxY * 0.35 + gothicBound * 0.65;
  return edgeX * smoothstep(limitY + 0.025, limitY - 0.02, ny);
}
`;

/**
 * Creates a physical backlit stained-glass ShaderMaterial with:
 * - Hand-blown antique glass surface ripple refraction (Snell's Law offset)
 * - Chromatic R/G/B dispersion across beveled glass ripples
 * - Dynamic exterior solar flare hotspot that glides across the panes with mouse movement
 * - Crisp dark metallic lead came relief & grazing Fresnel reflections
 */
export function createStainedGlassMaterial(params: {
  glassMap: THREE.Texture;
  normalMap: THREE.Texture;
  archStyle: number;
  outwardNormal: THREE.Vector3;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uGlassMap: { value: params.glassMap },
      uGlassNormalMap: { value: params.normalMap },
      uSunDir: { value: new THREE.Vector3(0, 0.5, -0.86) },
      uOutwardNormal: { value: params.outwardNormal.clone().normalize() },
      uArchStyle: { value: params.archStyle },
      uDispersion: { value: 1.0 },
      uIntensity: { value: 1.25 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGlassMap;
      uniform sampler2D uGlassNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uOutwardNormal;
      uniform float uArchStyle;
      uniform float uDispersion;
      uniform float uIntensity;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      ${ARCH_MASK_GLSL}

      void main() {
        float arch = windowArchMask(vUv, uArchStyle);
        if (arch < 0.01) discard;

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vWorldNormal);

        // Hand-blown cathedral glass ripple normal perturbation (dual-scale antique waviness)
        vec3 nSample1 = texture2D(uGlassNormalMap, vUv * vec2(3.5, 5.5)).xyz * 2.0 - 1.0;
        vec3 nSample2 = texture2D(uGlassNormalMap, vUv * vec2(9.0, 14.0) + vec2(0.37, 0.21)).xyz * 2.0 - 1.0;
        vec3 nSample = normalize(nSample1 * 0.72 + nSample2 * 0.28);
        vec2 refractShift = nSample.xy * 0.0055 * uDispersion;

        // View-angle & sun-angle Snell chromatic dispersion across RGB wavelengths
        vec2 sunParallax = vec2(dot(V, vec3(1.0, 0.0, 0.0)) - uSunDir.x, V.y - uSunDir.y) * 0.0048 * uDispersion;
        vec2 uvR = clamp(vUv + refractShift * 0.84 + sunParallax * 0.72, 0.002, 0.998);
        vec2 uvG = clamp(vUv + refractShift * 1.00 + sunParallax * 1.00, 0.002, 0.998);
        vec2 uvB = clamp(vUv + refractShift * 1.24 + sunParallax * 1.40, 0.002, 0.998);

        vec4 sR = texture2D(uGlassMap, uvR);
        vec4 sG = texture2D(uGlassMap, uvG);
        vec4 sB = texture2D(uGlassMap, uvB);

        vec3 glassColor = vec3(sR.r, sG.g, sB.b);
        float transmittance = sG.a;

        // Soft 4-tap optical scatter halo so intense sunlight subtly blooms across lead cames (Ref 2 feel)
        vec2 bloomOff = vec2(0.0085, 0.006);
        vec4 bl1 = texture2D(uGlassMap, clamp(vUv + bloomOff, 0.002, 0.998));
        vec4 bl2 = texture2D(uGlassMap, clamp(vUv - bloomOff, 0.002, 0.998));
        vec4 bl3 = texture2D(uGlassMap, clamp(vUv + vec2(bloomOff.x, -bloomOff.y), 0.002, 0.998));
        vec4 bl4 = texture2D(uGlassMap, clamp(vUv + vec2(-bloomOff.x, bloomOff.y), 0.002, 0.998));
        vec3 glassHalo = (bl1.rgb * bl1.a + bl2.rgb * bl2.a + bl3.rgb * bl3.a + bl4.rgb * bl4.a) * 0.25;

        // How directly the external sun shines through this window's exterior face
        float sunIncidence = max(0.0, dot(uSunDir, uOutwardNormal));
        float skylightAmbient = 0.22;

        // Exterior translucent twilight-to-sun sky depth visible through crystal-clear cathedral glass
        vec3 viewRay = normalize(vWorldPos - cameraPosition);
        float skyGrad = smoothstep(-0.15, 0.68, viewRay.y);
        vec3 exteriorSky = mix(vec3(0.54, 0.62, 0.80), vec3(0.14, 0.22, 0.44), skyGrad);
        // Subtle drifting evening cloud wisps & depth parallax behind the crystal panes
        float cloudRipple = 0.5 + 0.5 * sin(vUv.x * 7.5 + vUv.y * 4.2 + uTime * 0.09 + nSample1.x * 2.8);
        exteriorSky *= (0.72 + 0.42 * cloudRipple);

        // Direct backlit solar disk / refraction burst when viewing toward the sun through glass
        float sunAlign = max(0.0, dot(viewRay, uSunDir));
        float solarCore = pow(sunAlign, 10.0) * 1.48 * smoothstep(0.03, 0.45, sunIncidence);
        float solarHalo = pow(sunAlign, 2.8) * 0.72 * smoothstep(0.0, 0.35, sunIncidence);

        // Build glossy perturbed glass surface normal for realistic Fresnel & clearcoat specular sheen
        vec3 upRef = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 glossyN = normalize(N + (T * nSample.x + B * nSample.y) * 0.34);

        // Physical Schlick Fresnel (antique crown glass IOR ~ 1.54 -> F0 = 0.046)
        float ndotv = max(0.0, dot(glossyN, V));
        float fresnelGlass = 0.046 + (1.0 - 0.046) * pow(1.0 - ndotv, 3.6);

        // Crisp specular clearcoat glints from interior ruined-roof skylight & stained-glass bounce
        vec3 skyLightDir = normalize(vec3(-0.32, 0.86, 0.38));
        vec3 halfSky = normalize(skyLightDir + V);
        float glassGlossTight = pow(max(0.0, dot(glossyN, halfSky)), 128.0) * 1.35;
        float glassSheenBroad = pow(max(0.0, dot(glossyN, halfSky)), 22.0) * 0.24;

        // Secondary bevel highlight along wavy hand-blown crown-glass ripples
        vec3 rimDir = normalize(vec3(0.45, 0.55, 0.65));
        float bevelGlint = pow(max(0.0, dot(glossyN, normalize(rimDir + V))), 64.0) * 0.48;
        float sparkle = pow(max(0.0, dot(reflect(-uSunDir, glossyN), V)), 28.0) * 0.68 * sunIncidence;

        // Optical Beer-Lambert tinted transmission blending clear exterior sky depth + rich jewel pigment
        float totalLight = (skylightAmbient + sunIncidence * 0.95 + solarHalo) * uIntensity;
        vec3 richPigment = pow(max(glassColor, vec3(0.001)), vec3(1.12));
        vec3 transmitted = richPigment * (totalLight + exteriorSky * 0.66);
        // Warm golden solar radiance shining through the heart of the glass (Ref 2 signature!)
        vec3 warmCore = mix(glassColor * vec3(1.35, 1.12, 0.72), vec3(1.0, 0.88, 0.52), 0.42);
        transmitted += warmCore * solarCore * uIntensity;
        transmitted += glassColor * sparkle;

        // Glossy wet-crystal reflection layer across the interior surface of the glass
        vec3 reflectionCol = mix(vec3(0.28, 0.42, 0.68), vec3(0.98, 0.95, 0.88), clamp(glassGlossTight + bevelGlint, 0.0, 1.0));
        vec3 litGlass = transmitted + reflectionCol * (fresnelGlass * 0.68 + glassGlossTight + glassSheenBroad + bevelGlint * 0.5);
        // Filmic highlight shoulder compression preserves crisp crystal transparency without neon clipping
        litGlass = litGlass / (1.0 + litGlass * 0.26);

        // Dark soldered lead cames & stone mullions: authentic aged lead with metallic bevel glint + subtle sunlit edge halation
        float leadSpec = pow(max(0.0, dot(N, halfSky)), 32.0) * 0.28;
        float leadFresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
        vec3 leadColor = vec3(0.014, 0.015, 0.020) + vec3(0.13, 0.14, 0.18) * (leadFresnel * 0.65 + leadSpec);
        // Subtle warm optical halation bleeding softly across the dark lead edges where sun is brightest
        leadColor += glassHalo * (0.14 + solarCore * 0.42 + solarHalo * 0.22) * uIntensity;

        vec3 finalColor = mix(leadColor, litGlass, transmittance);

        // Subtle stone frame edge vignette at arch perimeter
        finalColor *= smoothstep(0.0, 0.07, arch);

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
    transparent: false,
    side: THREE.FrontSide,
  });
}

export interface ProjectedWindowUniformData {
  centers: THREE.Vector3[];
  normals: THREE.Vector3[];
  rights: THREE.Vector3[];
  ups: THREE.Vector3[];
  sizes: THREE.Vector2[];
  archStyles: number[];
  texIndices: number[]; // 0 = back main window texture, 1 = side lancet texture
}

/**
 * Creates the physically-simulated Sanctuary Stone Surface ShaderMaterial
 * for the dark tiled floor, dark isolated obsidian walls, columns, and vaults.
 *
 * Performs live analytical 3D ray-plane intersection against all 5 perimeter
 * stained-glass windows simultaneously, projecting perspective-accurate,
 * distance-softened, chromatically dispersed colored light carpets across
 * the textured dark stone tiles and opposing walls!
 */
export function createSanctuarySurfaceMaterial(params: {
  tileAlbedoMap: THREE.Texture;
  tileNormalMap: THREE.Texture;
  backGlassMap: THREE.Texture;
  sideGlassMap: THREE.Texture;
  windowData: ProjectedWindowUniformData;
  uvScale: THREE.Vector2;
  baseDarkness: number;
  specularStrength: number;
  isSoftwareGl: boolean;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTileAlbedo: { value: params.tileAlbedoMap },
      uTileNormal: { value: params.tileNormalMap },
      uBackGlassMap: { value: params.backGlassMap },
      uSideGlassMap: { value: params.sideGlassMap },
      uSideAtlasMode: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0, 0.5, -0.86) },
      uDispersion: { value: 1.0 },
      uIntensity: { value: 1.25 },
      uUvScale: { value: params.uvScale },
      uBaseDarkness: { value: params.baseDarkness },
      uSpecularStrength: { value: params.specularStrength },
      uWinCenter: { value: params.windowData.centers },
      uWinNormal: { value: params.windowData.normals },
      uWinRight: { value: params.windowData.rights },
      uWinUp: { value: params.windowData.ups },
      uWinSize: { value: params.windowData.sizes },
      uWinArchStyle: { value: params.windowData.archStyles },
      uWinTexIndex: { value: params.windowData.texIndices },
    },
    defines: {
      NUM_WINDOWS: 5,
      SOFT_PENUMBRA: params.isSoftwareGl ? 0 : 1,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTileAlbedo;
      uniform sampler2D uTileNormal;
      uniform sampler2D uBackGlassMap;
      uniform sampler2D uSideGlassMap;
      uniform float uSideAtlasMode;
      uniform vec3 uSunDir;
      uniform float uDispersion;
      uniform float uIntensity;
      uniform vec2 uUvScale;
      uniform float uBaseDarkness;
      uniform float uSpecularStrength;

      uniform vec3 uWinCenter[NUM_WINDOWS];
      uniform vec3 uWinNormal[NUM_WINDOWS];
      uniform vec3 uWinRight[NUM_WINDOWS];
      uniform vec3 uWinUp[NUM_WINDOWS];
      uniform vec2 uWinSize[NUM_WINDOWS];
      uniform float uWinArchStyle[NUM_WINDOWS];
      uniform float uWinTexIndex[NUM_WINDOWS];

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      ${ARCH_MASK_GLSL}

      vec4 sampleWindowTex(float texIdx, vec2 uv) {
        if (texIdx < 0.5) {
          return texture2D(uBackGlassMap, uv);
        }
        if (uSideAtlasMode > 0.5) {
          // 2x2 Allegorical Side Window Atlas:
          // texIdx 1 -> TL (Design), 2 -> TR (Engineering), 3 -> BL (Video), 4 -> BR (Contact)
          float sideSlot = clamp(floor(texIdx - 0.5), 0.0, 3.0);
          float col = mod(sideSlot, 2.0);
          float rowTop = 1.0 - floor(sideSlot * 0.5);
          vec2 clampedUv = clamp(uv, 0.008, 0.992);
          vec2 atlasUv = vec2(col * 0.5 + clampedUv.x * 0.5, rowTop * 0.5 + clampedUv.y * 0.5);
          return texture2D(uSideGlassMap, atlasUv);
        }
        return texture2D(uSideGlassMap, uv);
      }

      // Samples the stained glass with physical distance-dependent penumbra softness,
      // soft optical scatter halo, and Snell chromatic R/G/B dispersion!
      vec3 sampleRefractedWindow(float texIdx, vec2 uv, float archStyle, float distT, vec2 dispDir) {
        float mask = windowArchMask(uv, archStyle);
        if (mask < 0.005) return vec3(0.0);

        // Optical chromatic dispersion grows smoothly with propagation distance t
        vec2 disp = dispDir * (0.0035 + distT * 0.0014) * uDispersion;
        vec2 uvR = clamp(uv + disp, 0.002, 0.998);
        vec2 uvG = clamp(uv, 0.002, 0.998);
        vec2 uvB = clamp(uv - disp * 1.28, 0.002, 0.998);

        vec4 cR = sampleWindowTex(texIdx, uvR);
        vec4 cG = sampleWindowTex(texIdx, uvG);
        vec4 cB = sampleWindowTex(texIdx, uvB);

        vec3 coreRgb = vec3(cR.r * cR.a, cG.g * cG.a, cB.b * cB.a);

        // Distance-dependent solar angular-diameter penumbra & optical diffusion
        // Crisp near window base, smoothly blooming into luminous velvety light farther across floor (Ref 1!)
        float blur = clamp(0.003 + distT * 0.0024, 0.003, 0.032);
        vec4 b1 = sampleWindowTex(texIdx, clamp(uv + vec2(blur, blur * 0.65), 0.002, 0.998));
        vec4 b2 = sampleWindowTex(texIdx, clamp(uv + vec2(-blur, blur * 0.65), 0.002, 0.998));
        vec4 b3 = sampleWindowTex(texIdx, clamp(uv + vec2(blur * 0.65, -blur), 0.002, 0.998));
        vec4 b4 = sampleWindowTex(texIdx, clamp(uv + vec2(-blur * 0.65, -blur), 0.002, 0.998));
        vec3 penumbra = (b1.rgb * b1.a + b2.rgb * b2.a + b3.rgb * b3.a + b4.rgb * b4.a) * 0.25;

        float softMix = smoothstep(1.2, 12.5, distT) * 0.68 + 0.16;
        vec3 rgb = mix(coreRgb, penumbra, softMix);
        // Subtle luminous scatter halo bleeding slightly across dark lead lines like real refracted sunlight
        rgb += penumbra * 0.22;

        return rgb * mask;
      }

      void main() {
        vec2 tiledUv = vUv * uUvScale;
        vec3 tileAlb = texture2D(uTileAlbedo, tiledUv).rgb;
        vec3 mapN = texture2D(uTileNormal, tiledUv).xyz * 2.0 - 1.0;

        // Build clean orthonormal tangent basis from geometric world normal
        vec3 geoN = normalize(vWorldNormal);
        vec3 upRef = abs(geoN.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
        vec3 T = normalize(cross(upRef, geoN));
        vec3 B = cross(geoN, T);
        vec3 N = normalize(geoN + (T * mapN.x + B * mapN.y) * 0.62);

        vec3 V = normalize(cameraPosition - vWorldPos);

        // Dark isolated medieval stone chamber ambient + subtle cool moonlit skylight grazing from the broken ceiling breach
        float hemi = geoN.y * 0.5 + 0.5;
        vec3 breachPos = vec3(-2.4, 10.2, -4.6);
        vec3 toBreach = breachPos - vWorldPos;
        float breachDist = length(toBreach);
        vec3 breachDir = toBreach / max(0.001, breachDist);
        float breachAtten = exp(-breachDist * 0.14) * max(0.0, dot(N, breachDir) * 0.72 + 0.28);
        vec3 skylightWash = vec3(0.11, 0.16, 0.27) * (0.35 + tileAlb * 3.8) * breachAtten;
        vec3 breachSpec = vec3(0.24, 0.34, 0.52) * pow(max(0.0, dot(N, normalize(breachDir + V))), 36.0) * breachAtten * uSpecularStrength * 0.55;

        vec3 darkAmbient = tileAlb * mix(vec3(0.07, 0.075, 0.095), vec3(0.14, 0.15, 0.18), hemi) * uBaseDarkness + skylightWash + breachSpec;

        vec3 projectedCaustics = vec3(0.0);
        vec3 specularCaustics = vec3(0.0);
        vec3 indirectGlow = vec3(0.0);

        float ndotl = max(0.0, dot(N, uSunDir));
        float geoFacing = smoothstep(-0.02, 0.10, dot(geoN, uSunDir));
        vec3 halfVec = normalize(uSunDir + V);
        float specPeak = pow(max(0.0, dot(N, halfVec)), 36.0) * uSpecularStrength;

        // Analytical 3D ray-plane projection through all 5 perimeter stained-glass windows
        for (int i = 0; i < NUM_WINDOWS; i++) {
          vec3 wCenter = uWinCenter[i];
          vec3 wNorm = uWinNormal[i];
          vec3 wRight = uWinRight[i];
          vec3 wUp = uWinUp[i];
          vec2 wSize = uWinSize[i];

          float denom = dot(uSunDir, wNorm);
          if (denom > 0.04) {
            float t = dot(wCenter - vWorldPos, wNorm) / denom;
            if (t > 0.05 && t < 38.0) {
              vec3 hitPos = vWorldPos + uSunDir * t;
              vec3 rel = hitPos - wCenter;
              vec2 winUv = vec2(
                dot(rel, wRight) / wSize.x + 0.5,
                dot(rel, wUp) / wSize.y + 0.5
              );

              if (winUv.x >= -0.04 && winUv.x <= 1.04 && winUv.y >= -0.04 && winUv.y <= 1.04) {
                vec2 dispDir = normalize(vec2(dot(uSunDir, wRight) + 0.22, dot(uSunDir, wUp) + 0.15));
                vec3 glassLight = sampleRefractedWindow(
                  uWinTexIndex[i],
                  winUv,
                  uWinArchStyle[i],
                  t,
                  dispDir
                );

                // Realistic distance falloff + grazing incidence attenuation
                float atten = (1.0 / (1.0 + 0.0085 * t * t)) * smoothstep(0.04, 0.34, denom);
                // Tactile stone tiles catch bright colored light on stone faces, recessed dark mortar grooves stay crisp!
                float tileMask = smoothstep(0.03, 0.11, dot(tileAlb, vec3(0.333)));
                float tileLuminance = mix(0.24, 1.38, tileMask) * (0.72 + mapN.z * 0.38);
                float diffuseWeight = (0.36 + 0.88 * ndotl) * geoFacing;

                projectedCaustics += glassLight * tileLuminance * diffuseWeight * atten * 2.38 * uIntensity;
                specularCaustics += glassLight * specPeak * tileMask * atten * geoFacing * 1.85 * uIntensity;
              }
            }

            // Soft colored ambient spill near window jambs & stone walls
            float distWin = length(vWorldPos - wCenter);
            float spill = exp(-distWin * 0.24) * (0.28 + denom * 0.95) * 0.24 * uIntensity;
            vec3 spillDir = normalize(wCenter - vWorldPos);
            float spillFacing = max(0.0, dot(geoN, spillDir) * 0.65 + 0.35);
            vec3 bounceTint = i == 0 ? vec3(0.96, 0.64, 0.28) : vec3(0.32, 0.54, 0.94);
            indirectGlow += bounceTint * (0.28 + tileAlb * 3.8) * spill * spillFacing * 0.68;
          }
        }

        // Distance atmospheric dark depth vignette toward far vault corners
        float camDist = length(vWorldPos - cameraPosition);
        float fogFactor = 1.0 - exp(-camDist * camDist * 0.00044);
        vec3 fogColor = vec3(0.012, 0.014, 0.020);

        vec3 color = darkAmbient + projectedCaustics + specularCaustics + indirectGlow;
        color = mix(color, fogColor, clamp(fogFactor, 0.0, 0.84));

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Creates a visibly glowing, physically striated additive volumetric god-ray ShaderMaterial
 * extending inward from a stained glass window along the live refracted sun direction.
 * Samples stained-glass colors across multiple vertical slices so colorful crepuscular shafts
 * slice unmistakably through the dark ruined cathedral air!
 */
export function createVolumetricBeamMaterial(
  glassMap: THREE.Texture,
  sliceV = 0.5
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uGlassMap: { value: glassMap },
      uSliceV: { value: sliceV },
      uIntensity: { value: 1.0 },
      uOpacity: { value: 0.26 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGlassMap;
      uniform float uSliceV;
      uniform float uIntensity;
      uniform float uOpacity;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        // Sample stained-glass color bands across the shaft cross-section (vUv.x)
        // Blend 3 vertical samples around uSliceV for rich crepuscular ruby/gold/cobalt rays
        vec4 texA = texture2D(uGlassMap, vec2(vUv.x, clamp(uSliceV + 0.14, 0.08, 0.92)));
        vec4 texB = texture2D(uGlassMap, vec2(vUv.x, clamp(uSliceV, 0.08, 0.92)));
        vec4 texC = texture2D(uGlassMap, vec2(vUv.x, clamp(uSliceV - 0.14, 0.08, 0.92)));
        vec3 rayCol = (texA.rgb * texA.a + texB.rgb * texB.a + texC.rgb * texC.a) / 2.05;
        float glassMask = max(max(texA.a, texB.a), texC.a);

        // Smooth origin emergence at glass pane + rich visible scattering stretching all the way onto the floor caustics
        float lengthwiseFade = smoothstep(0.0, 0.04, vUv.y) * pow(1.0 - vUv.y, 0.92);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        // Soft grazing angle fade prevents razor-sharp card seams while staying clearly visible from all nave angles
        vec3 V = normalize(cameraPosition - vWorldPos);
        float viewSoft = smoothstep(0.02, 0.28, abs(dot(normalize(vWorldNormal), V)));

        // Crisp multi-frequency crepuscular sunbeams + gentle swirling airborne cathedral dust haze
        float fineBeams = 0.56 + 0.44 * pow(0.5 + 0.5 * sin(vUv.x * 28.0 + 0.4), 1.5);
        float broadBeams = 0.72 + 0.28 * cos(vUv.x * 10.0 - 0.7);
        float dustDrift = 0.86 + 0.14 * sin(vUv.y * 9.0 - uTime * 0.48 + vUv.x * 5.0);

        float alpha = lengthwiseFade * edgeFade * viewSoft * (0.38 + 0.62 * glassMask) * fineBeams * broadBeams * dustDrift * uOpacity * uIntensity;
        // Luminous atmospheric Mie scattering tint (AdditiveBlending multiplies RGB by alpha once!)
        vec3 col = rayCol * 1.28 + vec3(0.20, 0.15, 0.08) * glassMask;
        gl_FragColor = vec4(col, clamp(alpha * 0.68, 0.0, 0.52));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Creates a cool-silver / twilight atmospheric skylight volumetric shaft
 * streaming diagonally down through the collapsed ruined cathedral roof breach
 * and ancient tree canopy.
 */
export function createSkylightShaftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        // vUv.y = 1 at the ruined roof breach, 0 toward the lower sanctuary floor
        float distDown = 1.0 - vUv.y;
        float lengthFade = smoothstep(0.0, 0.08, distDown) * pow(1.0 - distDown, 1.25);
        float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float viewSoft = smoothstep(0.05, 0.36, abs(dot(normalize(vWorldNormal), V)));

        // Distinct dappled twilight shafts filtering between the overhanging ancient branches & leaves
        float branchGap1 = pow(0.5 + 0.5 * sin(vUv.x * 21.0 + sin(uTime * 0.42) * 0.55), 1.8);
        float branchGap2 = 0.55 + 0.45 * cos(vUv.x * 9.5 - uTime * 0.18);
        float canopyStreaks = 0.35 + 0.65 * branchGap1 * branchGap2;
        float shimmer = 0.88 + 0.12 * sin(distDown * 7.5 - uTime * 0.45 + vUv.x * 4.2);

        float alpha = lengthFade * edgeFade * viewSoft * canopyStreaks * shimmer * 0.20 * uIntensity;
        vec3 skyTint = mix(vec3(0.62, 0.78, 1.0), vec3(0.88, 0.80, 0.70), distDown * 0.35);
        gl_FragColor = vec4(skyTint, clamp(alpha, 0.0, 0.28));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
