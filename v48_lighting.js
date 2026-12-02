/* A single sky draw call and a matching sun/moon light for every graphics preset. */
window.V48Lighting = (() => {
  const profiles = [
    {stage:-.25, top:0x3c80ba, horizon:0xb5cee2, light:0xffead3, ambient:.61, direct:.99, hemi:.36, clouds:.57, exposure:.99, fog:.005, altitude:.54},
    {stage:0, top:0x4d6c9e, horizon:0xe4a985, light:0xffc18c, ambient:.43, direct:.78, hemi:.27, clouds:.50, exposure:.96, fog:.006, altitude:.20},
    {stage:.28, top:0x495384, horizon:0xe6a27a, light:0xffa264, ambient:.32, direct:.54, hemi:.235, clouds:.53, exposure:.96, fog:.007, altitude:.012},
    {stage:.48, top:0x202e58, horizon:0x8981a0, light:0xd6deff, ambient:.22, direct:.27, hemi:.17, clouds:.32, exposure:.93, fog:.008, altitude:-.07},
    {stage:.88, top:0x0a162d, horizon:0x283850, light:0xa7c2f6, ambient:.095, direct:.14, hemi:.096, clouds:.21, exposure:.90, fog:.011, altitude:-.20},
    {stage:1, top:0x061021, horizon:0x1c2a42, light:0x9ab5e6, ambient:.075, direct:.11, hemi:.080, clouds:.18, exposure:.88, fog:.012, altitude:-.24}
  ];
  const solar = new THREE.Vector3(), direction = new THREE.Vector3();
  const moon = new THREE.Vector3(.44,.37,.78).normalize();
  const blend = new THREE.Color();
  let localGain = 1;

  function setColor(out, a, b, t) {
    return out.setHex(a).convertSRGBToLinear().lerp(blend.setHex(b).convertSRGBToLinear(),t);
  }

  function skyMaterial() {
    return new THREE.ShaderMaterial({
      side:THREE.BackSide,
      depthWrite:false,
      uniforms:{
        zenith:{value:new THREE.Color()}, horizon:{value:new THREE.Color()},
        sun:{value:solar}, moon:{value:moon}, dusk:{value:0}, night:{value:0},
        clouds:{value:0}, wind:{value:0}
      },
      vertexShader:`
        varying vec3 skyDirection;
        void main() {
          skyDirection = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader:`
        uniform vec3 zenith, horizon, sun, moon;
        uniform float dusk, night, clouds, wind;
        varying vec3 skyDirection;

        float hash(vec2 cell) {
          return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 cell = floor(p);
          vec2 f = fract(p);
          f = f*f*(3.0-2.0*f);
          return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
                     mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),f.x),f.y);
        }

        void main() {
          vec3 dir = normalize(skyDirection);
          float altitude = smoothstep(-0.075, 0.65, dir.y);
          vec3 sky = mix(horizon, zenith, altitude);
          float toSun = max(0.0, dot(dir, sun));
          vec2 skyAzimuth = normalize(dir.xz + vec2(0.0001, 0.0));
          float west = 0.5 + 0.5 * dot(skyAzimuth, normalize(sun.xz));
          float horizonBand = 1.0 - smoothstep(0.03,0.33,abs(dir.y));
          float warmSide = (1.0-night)*pow(toSun, 8.0);
          vec3 afterglow = mix(vec3(.085,.027,.075), vec3(.59,.19,.047), west*west);
          sky += afterglow * dusk * horizonBand;
          sky += vec3(0.35, 0.15, 0.057) * warmSide * mix(0.34, 1.0, dusk);
          sky += vec3(2.8, 1.67, 0.78) * (1.0-night) *
                 smoothstep(-0.05,0.025,sun.y) * smoothstep(-0.025,0.014,dir.y) *
                 smoothstep(0.99944, 0.99977, toSun);

          vec2 stars = dir.xz * 172.0;
          float starlight = smoothstep(0.987, 1.0, hash(floor(stars))) *
                            (1.0 - smoothstep(0.052, 0.22, length(fract(stars)-0.5)));
          sky += vec3(0.39,0.48,0.69)*starlight*night*smoothstep(0.15,0.58,dir.y);
          float toMoon = max(0.0, dot(dir, moon));
          float disk = smoothstep(0.99912, 0.99939, toMoon);
          float crescent = 1.0 - 0.67*smoothstep(0.99921, 0.99950, dot(dir,normalize(moon+vec3(.027,.012,0))));
          sky += vec3(.69,.83,1.0)*night*(disk*crescent + 0.06*pow(toMoon,90.0));

          if (dir.y > 0.045) {
            vec2 drift = dir.xz * (3.7 / max(dir.y,0.19)) + vec2(wind,0.0);
            float patches = 0.70*noise(drift) + 0.30*noise(drift*2.06);
            float coverage = smoothstep(0.43,0.78,patches) * smoothstep(0.045,0.23,dir.y) * clouds;
            float rim = smoothstep(.42,.58,patches) * (1.0-smoothstep(.59,.75,patches));
            vec3 sunsetCloud = mix(vec3(.34,.20,.30),vec3(.79,.35,.17),west*.60+rim*.25);
            vec3 bright = mix(vec3(.79,.81,.85), sunsetCloud, dusk);
            vec3 cloudColor = mix(bright,vec3(.026,.038,.063),night);
            sky = mix(sky, cloudColor, coverage);
          }
          gl_FragColor = vec4(sky, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }
      `
    });
  }

  function apply(stage, blackout=0, dt=0) {
    const next = profiles.findIndex(p=>p.stage>stage);
    const a = profiles[next<0?profiles.length-1:Math.max(0,next-1)];
    const b = profiles[next<0?profiles.length-1:next];
    const t = a===b ? 0 : THREE.MathUtils.clamp((stage-a.stage)/(b.stage-a.stage),0,1);
    const value = name => THREE.MathUtils.lerp(a[name],b[name],t);
    const night = THREE.MathUtils.smoothstep(stage,.31,.86);
    const dusk = THREE.MathUtils.smoothstep(stage,-.17,.22) * (1-THREE.MathUtils.smoothstep(stage,.30,.69));
    const power = 1-.49*THREE.MathUtils.clamp(blackout/.42,0,1);
    solar.set(-.76,value('altitude'),.49).normalize();
    direction.copy(solar);
    direction.y=Math.max(direction.y,.07);
    direction.normalize().lerp(moon,night).normalize();
    ambientLight.intensity=value('ambient')*power;
    dirLight.intensity=value('direct');
    dirLight.position.copy(dirLight.target.position).addScaledVector(direction,36);
    setColor(ambientLight.color,0xf4eedc,0xb6c7e8,night);
    setColor(dirLight.color,a.light,b.light,t);
    const hemi=window.hemiLight;
    if (hemi) {
      hemi.intensity=value('hemi')*power;
      setColor(hemi.color,a.horizon,b.horizon,t);
    }
    renderer.toneMappingExposure=value('exposure');
    localGain=THREE.MathUtils.lerp(.46,.98,Math.max(night,dusk*.53))*power;
    const uniforms=window.skyDomeMesh?.material.uniforms;
    if (!uniforms) return;
    setColor(uniforms.zenith.value,a.top,b.top,t);
    setColor(uniforms.horizon.value,a.horizon,b.horizon,t);
    uniforms.night.value=night;
    uniforms.dusk.value=dusk;
    uniforms.clouds.value=value('clouds');
    uniforms.wind.value+=dt*.022;
    if (scene.fog) {
      scene.fog.density=value('fog');
      scene.fog.color.copy(uniforms.horizon.value);
    }
  }

  return {skyMaterial,apply,localGain:()=>localGain};
})();
