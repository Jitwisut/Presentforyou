import * as T from "three";
import { useEffect, useMemo } from "react";
import { glassShape } from "./models";

// The background lives in CSS. Blend the tint over it and reflect two
// studio strips in view space without sampling an opaque scene buffer.
const vertexShader = `
  varying vec3 n, eye;
  varying float height;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    n = normalMatrix * normal;
    eye = -view.xyz;
    height = position.y;
    gl_Position = projectionMatrix * view;
  }
`;
const fragmentShader = `
  uniform vec3 tint;
  uniform float brightness;
  varying vec3 n, eye;
  varying float height;
  float strip(vec3 r, float angle, float width, float y, float lengthY) {
    vec2 uv = vec2((atan(r.x, r.z) - angle) / width, (r.y - y) / lengthY);
    return 1. - smoothstep(.75, 1.1, length(uv));
  }
  void main() {
    vec3 v = normalize(eye), normal = normalize(n);
    vec3 r = reflect(-v, normal);
    float edge = pow(1. - min(abs(dot(v,normal)),1.), 2.3);
    float thick = 1. - smoothstep(-.76, -.69, height) + smoothstep(.75,.79,height);
    float light = .84 * strip(r,-1.45,.16,.075,.22)
                + .48 * strip(r,-1.16,.038,.085,.13)
                + .66 * strip(r,1.94,.078,.075,.29)
                + .8 * smoothstep(.88,1.,r.y)
                + .42 * smoothstep(.94,1.,-r.y);
    if (!gl_FrontFacing) light *= .32;
    float density = .12 + .28 * thick + .64 * edge;
    vec3 body = pow(tint, vec3(2.4)) * (.96 - .58 * edge - .24 * thick);
    vec3 color = mix(body, vec3(1.), light);
    gl_FragColor = vec4(color * brightness, clamp(density + light, 0., .97));
    #include <colorspace_fragment>
  }
`;

export default function Glass({ tint, dim, shape }: { tint: string; dim: boolean; shape: number }) {
  const material = useMemo(() => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { tint: { value: new T.Color(tint) }, brightness: { value: dim ? 0.58 : 1 } }, transparent: true, side: T.DoubleSide, forceSinglePass: false, depthWrite: false }), [tint, dim]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh renderOrder={2} geometry={glassShape(shape)} material={material} dispose={null} />;
}
