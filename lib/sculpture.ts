// Orthographic view of a ribbed trefoil. The same geometry is reused every frame.
const vertex = `#version 300 es
in vec2 uv;
uniform float time;
uniform vec2 tilt;
uniform vec3 weights;
out vec3 normal, position;
out float occlusion;
const float tau = 6.28318530718;
mat2 turn(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec3 curve(float t) {
  vec3 knot=vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),-1.13*sin(3.*t));
  vec3 orbit=vec3(2.6*sin(t),-2.6*cos(t),-1.2*sin(3.*t));
  vec3 wave=vec3(2.9*sin(t),-1.67*sin(2.*t),1.25*cos(t));
  return weights.x*knot + weights.y*orbit + weights.z*wave;
}
void rotate(inout vec3 p) {
  p.xz *= turn(.17+.39*sin(time)+tilt.x);
  p.yz *= turn(.12+.26*cos(time)+tilt.y);
  p.xy *= turn(-.24+.26*sin(time+.4));
}
void main() {
  float t=uv.x*tau;
  vec3 center=curve(t);
  vec3 T=normalize(curve(t+.002)-curve(t-.002));
  vec3 U=normalize(cross(T,vec3(0,0,1)));
  vec3 V=cross(T,U);
  float angle=tau*uv.y;
  float twist=t*1.5+time+.6;
  vec3 A=U*cos(twist)+V*sin(twist);
  vec3 B=cross(T,A);
  vec3 R=A*cos(angle)*1.30+B*sin(angle)*.55;
  float phase=t*156.;
  float radius=.81+.035*cos(phase)+.055*cos(3.*t+time);
  vec3 p=center+radius*R;
  normal=normalize(normalize(A*cos(angle)*.55+B*sin(angle)*1.30)+T*.62*sin(phase));
  occlusion=.65+.35*cos(phase);
  rotate(p);
  rotate(normal);
  position=p;
  gl_Position=vec4((p.xy+vec2(.02,.12))/vec2(4.4,4.35),-p.z/6.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 normal,position;
uniform vec2 lamp;
in float occlusion;
out vec4 color;
float band(float x,float at,float size,float edge){
  return 1.-smoothstep(size-edge,size+edge,abs(x-at));
}
void main(){
  vec3 n=normalize(normal);
  vec3 r=reflect(vec3(0,0,-1),n);
  r=normalize(r+vec3(lamp,0.));
  float light=.055+.08*(n.y+.7)+.09*(1.-n.z);
  light+=.8*band(r.y+.24*r.x,.64,.27,.15);
  light+=.50*band(r.y-.32*r.x,-.55,.18,.12);
  light+=.54*band(r.x+.3*r.z,-.6,.24,.14);
  light+=.65*band(r.x-.2*r.z,.88,.12,.08);
  light+=.25*band(r.y,-.92,.1,.05);
  light=pow(light*.81,1.36);
  light*=occlusion * smoothstep(-3.9,1.3,position.z);
  light+=.028;
  color=vec4(light*.99,light,light*1.018+.005,1.);
}`;

export function sculpture(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const steps = 156 * 8,
    sides = canvas.clientWidth < 480 ? 32 : 48;
  const grid = new Float32Array((steps + 1) * (sides + 1) * 2);
  const faces = new Uint16Array(steps * sides * 6);
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= sides; j++) {
      const a = i * (sides + 1) + j,
        b = a + sides + 1;
      grid[2 * a] = i / steps;
      grid[2 * a + 1] = j / sides;
      if (i < steps && j < sides) faces.set([a, b, a + 1, b, b + 1, a + 1], (i * sides + j) * 6);
    }
  }
  const vertices = gl.createBuffer(),
    indices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  const coord = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(coord);
  gl.vertexAttribPointer(coord, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  const time = gl.getUniformLocation(program, 'time');
  const tilt = gl.getUniformLocation(program, 'tilt');
  const lamp = gl.getUniformLocation(program, 'lamp');
  const weights = gl.getUniformLocation(program, 'weights');
  return {
    render(t: number, x: number, y: number, lightX: number, lightY: number, blend: Float32Array) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time, t);
      gl.uniform2f(tilt, x, y);
      gl.uniform2f(lamp, lightX, lightY);
      gl.uniform3fv(weights, blend);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    },
  };
}
