export const skyFragment=`
  varying vec3 dir;
  uniform vec3 top,horizon,cloud,keyDir,keyGlow,moonDir;
  uniform float cloudAmount,drift,nightMix;

  float hash(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  float density(vec2 p,float shape){
    mat2 turn=mat2(.82,.57,-.57,.82);
    float base=noise(p)*.56;
    p=turn*p*2.05+vec2(4.6,8.2);base+=noise(p)*.27;
    p=turn*p*2.12+vec2(5.7,1.2);base+=noise(p)*.12;
    base+=noise(turn*p*2.42)*.05;
    return smoothstep(shape-.07,shape+.16,base);
  }
  void main(){
    vec3 n=normalize(dir),sunDir=normalize(keyDir);
    float y=max(n.y,0.);
    float up=pow(clamp(y*1.3,0.,1.),.49);
    vec3 rayleigh=mix(horizon,top,up);
    float sunlight=1.-smoothstep(.60,1.,nightMix);
    float angle=max(dot(n,sunDir),0.);
    float haze=pow(angle,8.)*.26+pow(angle,64.)*.38;
    rayleigh+=keyGlow*haze*sunlight*(1.-.46*up);
    rayleigh+=keyGlow*smoothstep(.99975,.99994,angle)*3.5*sunlight;
    // Two cloud heights move at different speeds. The density gradient shades
    // each bank from the same direction as the scene's key light.
    vec2 wind=vec2(drift,-.47*drift);
    vec2 high=n.xz/(y+.45)*2.15+wind*.43+vec2(19.1,5.8);
    float shear=noise(high*.65)*1.8;
    float veil=smoothstep(.55,.80,noise(high*vec2(.74,2.3)+shear))*.27*smoothstep(.02,.21,y);
    vec3 sky=mix(rayleigh,mix(cloud,keyGlow,.16*sunlight),veil*(1.-nightMix*.50));
    vec2 field=n.xz/(.24+y)*1.72+wind;
    float cover=mix(.565,.505,cloudAmount);
    float mass=density(field,cover);
    float nearSun=density(field+sunDir.xz*.29,cover);
    float lit=clamp(.56+(mass-nearSun)*1.45,0.,1.);
    float forward=pow(angle,12.)*sunlight;
    vec3 undersides=mix(cloud*vec3(.46,.53,.66),cloud*.39,nightMix);
    vec3 edge=mix(cloud,keyGlow,.16+forward*.41)*(1.05+forward*.27);
    vec3 banks=mix(undersides,edge,lit);
    float opacity=mass*smoothstep(.007,.10,y)*(1.-nightMix*.35);
    vec2 starUV=vec2(atan(n.z,n.x),asin(clamp(n.y,-1.,1.)))*106.;
    vec2 cell=floor(starUV);
    float seed=hash(cell);
    float star=max(0.,1.-length(fract(starUV)-vec2(.22+.56*hash(cell+13.),.23+.54*hash(cell-9.)))*9.);
    sky+=vec3(.52,.68,1.)*star*step(.986,seed)*smoothstep(.70,1.,nightMix)*smoothstep(.09,.31,y)*.74;
    float moonDot=max(dot(n,moonDir),0.);
    float moonFade=smoothstep(.60,1.,nightMix);
    vec3 tangent=normalize(cross(vec3(0.,1.,0.),moonDir));
    vec2 lunar=vec2(dot(n,tangent),dot(n,cross(moonDir,tangent)))*42.;
    float moonDisc=smoothstep(.99962,.99978,moonDot);
    float maria=noise(lunar*2.7+4.3)*.61+noise(lunar*6.5)*.39;
    float craters=smoothstep(.33,.65,maria);
    vec3 moonlight=vec3(.58,.70,1.)*pow(moonDot,92.)*.16;
    moonlight+=mix(vec3(.70,.76,.87),vec3(1.22,1.30,1.44),craters)*moonDisc;
    sky+=moonlight*moonFade;
    banks+=vec3(.38,.46,.66)*pow(moonDot,8.)*moonFade*(.04+lit*.12);
    gl_FragColor=vec4(mix(sky,banks,opacity),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
