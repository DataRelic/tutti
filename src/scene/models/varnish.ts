import {
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ShaderMaterial,
} from "three"
import { hash } from "../math.ts"

const vertexShader = /* glsl */ `
  attribute float surface;
  uniform float pluck;
  varying float vFinish;
  varying vec3 vNormal, vPoint, vEye;
  void main() {
    vec3 displaced=position;
    if (surface==11. && abs(position.x)<7. && position.y>-133. && position.y<197.) {
      float u=(position.y+133.)/330.;
      displaced.x+=pluck*sin(3.14159265*u)*(position.x<0.?1.:-.19);
    }
    vec4 p = modelViewMatrix * vec4(displaced,1.);
    vEye = -p.xyz;
    vNormal = normalMatrix * normal;
    vPoint = position;
    vFinish = surface;
    gl_Position = projectionMatrix * p;
  }
`

// A painted environment, evaluated in the reflection vector. Cool sky,
// crisp strips of light through foliage, a dark horizon and warm ground.
// Finish values correspond to the workshop's surface table.
const fragmentShader = /* glsl */ `
  varying float vFinish;
  varying vec3 vNormal, vPoint, vEye;
  uniform float power, haze, sun, time;
  uniform sampler2D flecks;
  float noise(vec2 p) { return texture2D(flecks,p/256.).r; }
  float shine(float value, float width) { return exp(-value*value/width); }
  float saturate(float n) { return clamp(n,0.,1.); }
  vec3 landscape(vec3 r) {
    float h = r.y + r.x*.11 + .045*sin(8.*r.z+3.*r.x);
    vec3 col = mix(vec3(.22,.41,.68),vec3(.88,.94,1.),smoothstep(.15,.83,h));
    col = mix(vec3(.06,.11,.21),col,smoothstep(.04,.11,h));
    col = mix(col,vec3(.90,.54,.31),1.-smoothstep(-.66,-.24,h));
    col = mix(col,vec3(.15,.16,.28),1.-smoothstep(-.91,-.80,h));
    col *= 1.-.33*shine(h-.88,.002);
    col += vec3(1.,.94,.76)*(.64*shine(h-.16,.0017) + .47*shine(h+.33,.005));
    col += vec3(.54,.65,.79)*(.87*shine(h+.11,.0009)+.5*shine(h+.88,.001));
    float spec = .67*r.x + .18*r.y + .71*r.z;
    col *= .85+.25*smoothstep(-.55,-.45,spec)-.4*shine(spec+.36,.003);
    col += vec3(1.,.94,.78)*(.48*shine(spec-.65,.0008)+.82*shine(spec+.72,.001));
    col += vec3(1.0,.61,.12)*.81*pow(saturate(dot(r,normalize(vec3(-.72,.38,-.48)))),14.);
    return col;
  }
  void main(){
    vec3 eye = normalize(vEye);
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n=-n;
    float gloss = noise(vPoint.xy*.21+vPoint.zy*.36);
    vec3 r = reflect(-eye,n);
    float rim = pow(1.-saturate(dot(eye,n)),2.35);
    vec3 light = normalize(vec3(-.68,.64,.42));
    float key = saturate(dot(n, light));
    float face = saturate(dot(n, eye));
    float side = saturate(dot(n,normalize(vec3(.88,.16,-.33))));
    float bright = saturate(dot(r,light));
    float hot = pow(bright,30.) + 1.15*pow(bright,98.);
    float k = floor(vFinish+.5);
    vec3 col = vec3(0.);
    vec3 fire = vec3(1.,.61,.14);
    float kick = shine(r.x + .19*r.y + .4,.012)*(.3+.7*key);
    float ambient = .22 + .18*n.y+.6*key+.12*face;

    if(k==13.){
      // The bell reflects blue sky on one side and the valley in the
      // other. Let the recess stay dark against the sunlit clouds.
      vec3 field = landscape(r);
      float reflection = dot(field, vec3(.51,.38,.11));
      float shineBand = smoothstep(.18,.79,reflection);
      col = mix(vec3(.107,.064,.125),vec3(1.13,.69,.15),shineBand);
      col += vec3(.26,.41,.69)*smoothstep(.75,1.19,reflection);
      col += hot*.86;
      if (!gl_FrontFacing) col *= .32+.49*shineBand;
      col *= .65+.35*face;
    } else if(k==0. || k==1. || k==7. || k==8.){
      vec3 field = landscape(r);
      vec3 gold = field*vec3(1.35,.86,.27) + vec3(.12,.015,0.);
      gold += vec3(.2,.23,.22)*smoothstep(.76,1.3,field.r);
      col = k==1.?gold:field*vec3(.95,1.,1.04)+vec3(.02,.04,.055);
      if(k==7.) col = field*vec3(.29,.33,.41);
      if(k==8.) col = gold*vec3(.83,.64,.6)+vec3(.24,.025,.02);
      col=col*(.89+.08*gloss)+hot*vec3(.72,.79,1.)+rim*.12;
      col *= .69+.31*face;
      float radius = length(vPoint.xz);
      float occlusion = 1.-.21*smoothstep(-.4,.4,n.z)*smoothstep(.0,10.,vPoint.z);
      col*=mix(1.,occlusion,(1.-smoothstep(15.,25.,radius))*step(vPoint.y,4.));
      col=mix(col,vec3(.85,.90,.96),.11);
      col=col/(.89+.22*col);
    } else if(k==2.){
      float wood = noise(vPoint.xy*vec2(1.16,.031));
      wood = mix(.33,wood,.38);
      col = mix(vec3(.045,.024,.051),vec3(.144,.089,.092),wood) * (.5+ambient);
      col += landscape(r)*vec3(.1,.12,.17) *(.45+.55*wood);
      col += hot*.37 + kick*vec3(.12,.16,.19) + rim*vec3(.23,.18,.19);
      col += vec3(.23,.16,.09)*shine(r.x+.46,.014)*pow(face,3.);
      if (vPoint.y> -82. && vPoint.y<196. && abs(vPoint.x)<22. && vPoint.z>20.) {
        float crossing = mix(5.3,11.,(196.-vPoint.y)/329.);
        float d = abs(abs(vPoint.x-1.42)-crossing);
        col *= 1.-.52*shine(d-crossing*.5,1.9);
      }
    } else if(k==3. || k==4. || k==12. || k==14.){
      vec2 p = vPoint.xy;
      float bump = noise(p*.038) + .32*noise(p*.12);
      float streak = noise(vec2(p.x*1.3+bump*.84,p.y*.041));
      float ribbon = noise(vec2(p.x*.22+bump*.47,p.y*.009));
      float knot = noise(vec2(p.x*.028,p.y*.14+.22*bump));
      float grain = .79 + .18*streak+.13*ribbon+.08*bump+.05*knot;
      float slope = .55*key+.13*face+.05*n.y;
      float heart = .12+.73*ribbon+.15*streak;
      vec3 deep = vec3(.23,.013,.028);
      vec3 red = vec3(.76,.103,.015);
      vec3 honey = vec3(1.22,.55,.13);
      float lit = smoothstep(.08,.75,slope);
      col = mix(deep,red,smoothstep(.04,.55,slope));
      col = mix(col,honey,smoothstep(.45,.91,slope))*grain;
      if(k==12. || k==14.) {
        // Thin bands of softer timber catch oblique light through the varnish.
        float ribs = noise(vec2(p.x*.032+sin(.46*p.y)*.04,p.y*.6+2.*bump));
        col *= .83+.11*ribs+.14*heart+.03*gloss;
        col += vec3(.33,.072,.013) * smoothstep(.35,1.,bump) *(.3+.7*lit);
        col = mix(col, vec3(.28,.023,.013),.3*smoothstep(.89,1.,abs(p.x)*.01));
        float w = mix(22.,11.,saturate((p.y+78.)/270.));
        float underBoard = (1.-smoothstep(w-2.,w+16.,abs(p.x-5.)))*smoothstep(-104.,-77.,p.y);
        float underTail = (1.-smoothstep(12.,35.,abs(p.x-5.)))*(1.-smoothstep(-193.,-171.,p.y));
        float bridge = shine(p.y+144.,50.)*(1.-smoothstep(20.,34.,abs(p.x-7.)));
        float chin = shine(p.x+40.,1310.)*shine(p.y+246.,850.);
        float occlusion = max(max(bridge*.72,underBoard),max(underTail,chin));
        col *= 1.-.68*occlusion;
        col *= 1.-.22*shine(p.y+121.,68.);
        col += vec3(1.,.51,.12)*(.53*shine(r.x+.59,.025)+.21*shine(r.x+.91,.018))*key*(1.-occlusion);
        col += vec3(.8,.43,.09)*.44*shine(r.x+.52*r.y-.11,.048)*key*(1.-occlusion);
      } else {
        col*= .71+.34*lit;
        col += vec3(.18,.09,.013)*knot;
      }
      // A translucent amber oil varnish on the viola.
      if(k==14.) col = vec3(col.r*.88+.064*key,.77*col.g+.21*col.r,.91*col.b+.039*col.r);
      if(k==4.) col = .65*col + vec3(.36,.22,.07)*(.65+.45*slope);
      col += vec3(.90,.48,.12)*(.29*pow(bright,5.)+.39*kick*key) + rim*fire*.68;
      col += vec3(1.,.84,.57)*(hot*.46+.24*shine(r.x*.6+r.y*.7-.21,.004)*key);
      col += vec3(.09,.048,.095)*max(0.,r.y);
    } else if(k==6. || k==9. || k==11.) {
      col = mix(vec3(.56,.30,.15),vec3(1.,.9,.7),.12+.78*ambient)+.09*gloss+hot*.24;
      if (k==9.) {
        float grain = noise(vPoint.xz*1.12) + .38*noise(vPoint.xz*.069);
        float edge = smoothstep(128.,199.,length(vPoint.xz));
        col=mix(vec3(.63,.48,.34),vec3(.98,.89,.73),key*.78+face*.16);
        col*= .93+.092*grain-.23*edge;
        float spot = length(vec2(abs(vPoint.x)-110.,vPoint.z-57.));
        col*= 1.-.2*shine(spot,853.)*step(25.,vPoint.y);
        col+= vec3(.14,.125,.11)*rim;
      }
      if (k==11.) col=vec3(.67,.54,.35)+vec3(.48,.49,.5)*key+hot;
    } else if(k==10.) {
      col=vec3(.33,.018,.014)+vec3(.6,.12,.07)*ambient+.37*hot;
    }
    if(k==13.) {
      col += .18*fire*side + .22*rim*vec3(1.,.58,.15) + power*.095*fire;
    } else if(k!=5.) {
      col += (sun*.29+.08)*fire*side;
      col += rim*(.24+.42*sun)*vec3(1.,.58,.15);
      col += power*(.05+.28*rim)*vec3(1.,.64,.25);
    }
    col = mix(col,vec3(.61,.63,.79)+vec3(.24,.09,-.09)*sun,k==13.?haze*.55:haze);
    gl_FragColor=vec4(col,1.);
  }`

let texture: DataTexture | undefined
function grain() {
  if (texture) return texture
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = hash(i) * 255
    pixels[i + 3] = 255
  }
  texture = new DataTexture(pixels, 256, 256)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function varnish() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: DoubleSide,
    uniforms: {
      power: { value: 0 },
      pluck: { value: 0 },
      haze: { value: 0 },
      sun: { value: 0 },
      time: { value: 0 },
      flecks: { value: grain() },
    },
  })
}
