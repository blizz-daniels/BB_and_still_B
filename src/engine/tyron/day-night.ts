// Adapted from blizz-daniels/tyron_myths_and_mythologies at 14a5022, apps/game/src/scenes/DayNight.ts.
import * as THREE from "three";
import { hashCoordinates } from "./random";

export const FIRST_JOURNEY_TIME = 15.5 / 24;
const { smoothstep, lerp } = THREE.MathUtils;
const moonlight = new THREE.Color(0x91a9db);
const morningLight = new THREE.Color(0xffa26e);
const daylight = new THREE.Color(0xffedcf);
const clearFog = new THREE.Color(0xb8d8e4);
const duskFog = new THREE.Color(0xc69392);
const nightFog = new THREE.Color(0x233055);
const nightGround = new THREE.Color(0x46536c);
const dayGround = new THREE.Color(0x80866b);

// Tileable coverage is sampled twice by the sky shader for drifting cloud layers.
function cloudCoverage(): THREE.DataTexture {
  const size = 128;
  const pixels = new Uint8Array(size * size);
  const layer = (x: number, z: number, count: number, seed: number) => {
    const u = (x / size) * count,
      v = (z / size) * count;
    const i = Math.floor(u),
      j = Math.floor(v);
    const fade = (n: number) => n * n * (3 - 2 * n);
    const n = (cx: number, cz: number) => hashCoordinates(seed, cx % count, cz % count) / 0xffffffff;
    return lerp(lerp(n(i, j), n(i + 1, j), fade(u - i)), lerp(n(i, j + 1), n(i + 1, j + 1), fade(u - i)), fade(v - j));
  };
  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      pixels[z * size + x] =
        255 * (layer(x, z, 5, 336) * 0.57 + layer(x, z, 11, 452) * 0.28 + layer(x, z, 24, 71) * 0.15);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export class DayNight {
  public time: number;
  public daylight = 0;
  public lanterns = 0;
  public readonly sunDirection = new THREE.Vector3();
  readonly fog = new THREE.FogExp2(0xb8d8e4, 0.0042);
  readonly hemisphere = new THREE.HemisphereLight(0xc4e5ff, 0x677467, 1.7);
  readonly directional = new THREE.DirectionalLight(0xffedcf, 2.3);
  public readonly texture = cloudCoverage();
  readonly sky = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        rain: { value: 0 },
        day: { value: 1 },
        twilight: { value: 0 },
        elapsed: { value: 0 },
        sunDirection: { value: this.sunDirection },
        cloudMap: { value: this.texture },
      },
      vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }`,
      fragmentShader: `
      uniform float day, twilight, elapsed, rain;
      uniform vec3 sunDirection;
      uniform sampler2D cloudMap;
      varying vec3 direction;

      float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      void main() {
        vec3 ray = normalize(direction);
        float altitude = smoothstep(-0.08, 0.86, ray.y);
        float sun = dot(ray, sunDirection);
        float facing = clamp(sun, 0.0, 1.0);
        vec3 night = mix(vec3(.032, .052, .10), vec3(.006, .014, .038), altitude);
        vec3 sky = mix(night, mix(vec3(.62, .77, .90), vec3(.038, .25, .59), altitude), day);
        sky = mix(sky, vec3(1.0, .28, .065), twilight * pow(1.0 - altitude, 4.0) * (.35 + .64 * pow(facing, 2.0)));

        float sunVisible = smoothstep(-.08, .025, sunDirection.y);
        sky += vec3(.78, .36, .11) * pow(facing, 32.0) * sunVisible;
        sky = mix(sky, vec3(6., 3.75, 1.42), smoothstep(.99922, .99969, sun) * sunVisible);
        float moon = dot(ray, -sunDirection);
        float moonVisible = smoothstep(-.04, .12, -sunDirection.y) * (1.0 - day);
        sky += vec3(.095, .135, .24) * pow(max(0.0, moon), 18.0) * moonVisible;
        sky = mix(sky, vec3(.69, .83, 1.), smoothstep(.99895, .99938, moon) * moonVisible);

        vec2 stars = vec2(atan(ray.z, ray.x) * 82.0, asin(ray.y) * 136.0);
        float starNoise = random(floor(stars));
        float sparkle = 1.0 - smoothstep(.045, .19, length(fract(stars) - vec2(.5)));
        sky += vec3(.7, .82, 1.) * sparkle * smoothstep(.985, 1.0, starNoise)
          * (1.0 - smoothstep(.02, .29, day)) * smoothstep(.04, .35, ray.y);

        vec2 uv = ray.xz / max(.11, ray.y + .18);
        vec2 wind = vec2(elapsed * .0035, elapsed * .0012);
        float lower = texture2D(cloudMap, uv * .28 + wind).r;
        float upper = texture2D(cloudMap, uv * .51 + vec2(.43, .19) - wind * .7).r;
        float cloud = lower * .78 + upper * .22;
        float cover = smoothstep(.49, .72, cloud) * smoothstep(.025, .235, ray.y);
        vec3 cloudColor = mix(vec3(.075, .103, .159), mix(vec3(.62, .69, .77), vec3(.99, .96, .89), smoothstep(.46, .71, cloud)), day);
        cloudColor = mix(cloudColor, vec3(.83, .49, .44), twilight * (.22 + facing * .38));
        vec3 clearSky = mix(sky, cloudColor, cover * (1. - .8 * pow(facing, 140.)));
        vec3 overcast = mix(vec3(.018,.030,.061),vec3(.35,.46,.53),day) * (.78+.38*cloud);
        gl_FragColor = vec4(mix(clearSky, overcast, rain*.82), 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  );
  private readonly lamps = Array.from({ length: 1 }, () => new THREE.PointLight(0xffb36b, 0, 11, 1.8));
  private readonly sources: THREE.Vector3[] = [];
  private readonly lightTarget = new THREE.Vector3();
  private readonly cloudOffset: number;
  private elapsed = 0;

  public constructor(
    private readonly scene: THREE.Scene,
    time = FIRST_JOURNEY_TIME,
  ) {
    this.time = Number.isFinite(time) ? THREE.MathUtils.euclideanModulo(time, 1) : FIRST_JOURNEY_TIME;
    this.cloudOffset = this.time * 32;
    scene.fog = this.fog;
    this.sky.name = "Sky, clouds and stars";
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 10;
    this.sky.scale.setScalar(0.35);
    this.directional.castShadow = true;
    this.directional.shadow.mapSize.set(1024, 1024);
    const camera = this.directional.shadow.camera;
    camera.left = -82;
    camera.right = 82;
    camera.top = 82;
    camera.bottom = -82;
    camera.far = 260;
    camera.updateProjectionMatrix();
    this.directional.shadow.normalBias = 0.05;
    for (const lamp of this.lamps) {
      lamp.name = "Powered circuit";
      lamp.visible = true;
    }
    scene.add(this.sky, this.hemisphere, this.directional, this.directional.target, ...this.lamps);
    this.setMinutes(this.time * 1440);
  }

  public get minutes(): number {
    return Math.floor(this.time * 1440);
  }

  public setMinutes(minutes: number, closeup = false): void {
    this.elapsed = minutes * 2;
    this.time = (minutes % 1440) / 1440;
    const hourAngle = (this.time - 0.25) * Math.PI * 2;
    this.sunDirection.set(-Math.cos(hourAngle), Math.sin(hourAngle) * 0.84, -0.38).normalize();
    const altitude = this.sunDirection.y;
    this.daylight = smoothstep(altitude, -0.19, 0.26);
    this.lanterns = 1 - smoothstep(altitude, -0.14, 0.16);
    const twilight = 1 - smoothstep(Math.abs(altitude), 0.025, 0.35);
    this.sky.material.uniforms.day!.value = this.daylight;
    this.sky.material.uniforms.twilight!.value = twilight;
    this.sky.material.uniforms.elapsed!.value = this.elapsed + this.cloudOffset;
    this.fog.color
      .copy(nightFog)
      .lerp(clearFog, this.daylight)
      .lerp(duskFog, twilight * 0.32);
    this.fog.density = lerp(0.023, 0.018, this.daylight);
    this.hemisphere.intensity = lerp(.79, 1.82, this.daylight);
    this.hemisphere.color.copy(moonlight).lerp(clearFog, this.daylight);
    this.hemisphere.groundColor.copy(nightGround).lerp(dayGround, this.daylight);
    if (closeup) {
      // Warm bounce from the street or room to keep eyes visible under caps and shop awnings.
      this.hemisphere.groundColor.lerp(daylight, .24);
      this.hemisphere.intensity += .58;
    }
    this.directional.intensity = 3.24 * smoothstep(altitude, -0.025, 0.18) + 0.52 * smoothstep(-altitude, 0.035, 0.35);
    this.directional.color.copy(altitude >= 0 ? morningLight : moonlight);
    if (altitude >= 0) this.directional.color.lerp(daylight, smoothstep(altitude, 0.02, 0.57));
  }

  public positionLights(player: THREE.Vector3, fixtures: THREE.Vector3[]): void {
    this.sky.position.copy(player);
    this.lightTarget.set(Math.round(player.x / 8) * 8, 0, Math.round(player.z / 8) * 8);
    this.directional.target.position.copy(this.lightTarget);
    this.directional.position
      .copy(this.lightTarget)
      .addScaledVector(this.sunDirection, this.sunDirection.y >= 0 ? 105 : -105);
    this.directional.position.y = Math.max(14, this.directional.position.y);
    // The caller has already filtered the fixtures by grid, circuit and switch.
    this.sources.length = 0;
    for (const p of fixtures) if (p.distanceToSquared(player) < 18 ** 2) this.sources.push(p);
    this.sources.sort((a, b) => a.distanceToSquared(player) - b.distanceToSquared(player));
    for (const [i, lamp] of this.lamps.entries()) {
      const source = this.sources[i];
      lamp.intensity = 0;
      if (!source) continue;
      lamp.position.copy(source);
      const flicker = Math.sin(this.elapsed * 3.9 + source.x * 0.43 + source.z * 0.28);
      lamp.intensity = (12 + flicker * 0.18) * (0.6 + this.lanterns);
    }
  }

  public dispose(): void {
    this.scene.remove(this.sky, this.hemisphere, this.directional, this.directional.target, ...this.lamps);
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.texture.dispose();
    this.directional.shadow.dispose();
  }
}
