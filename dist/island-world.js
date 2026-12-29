// One renderer per island visit. No save model or live editor references.
import { near, walkRoute, regionalRewards } from './island-terrain.js';
import { cameraFrame, landmarkLayout, project } from './island-camera.js';
import { rabbitMesh } from './island-geometry.js';
import { companionBody, followerPosition, memoryTree, projectFriend } from './adventure/friend.js';
export { landmarks, home, terrain, walkRoute, regionalRewards } from './island-terrain.js';
export { worldView } from './island-camera.js';

const vertexShader = `
attribute vec3 point, tint;
attribute float effect;
uniform vec4 view;
uniform vec4 pose;
uniform vec2 angle;
uniform vec2 center;
uniform float time;
uniform vec2 arrival;
uniform vec4 freight; // in-flight x/z offsets, lift, background dimming
varying lowp vec3 color;
void main(){
  vec3 p=point;
  float offset=0.;
  if(effect==1.) offset=.06*sin(time*1.8+p.x*.68+p.z*.63);
  if(effect==2.) offset=.08*sin(time*2.3+p.y);

  // Only one newly finished scene moves, and only for its first 1.35 s.
  if(effect>=5. && effect==arrival.x) {
    float left=1.-smoothstep(.0,1.,arrival.y);
    if(effect==5.) p.y-=.58*left;
    if(effect==6.) p.x-=1.55*left;
    if(effect==7.) { p.x+=1.23*left; p.y+=.17*sin(arrival.y*6.283185); }
  }

  if(effect==8.) {p.xz += freight.xy; p.y += freight.z;}
  vec2 d = p.xz - vec2(11.5);
  vec2 q = vec2(dot(angle,d),dot(vec2(-angle.y,angle.x),d))+vec2(11.5);
  float h=p.y+offset;
  if(effect==4.){
    vec2 local=vec2(p.x*pose.z+p.z*pose.y,p.z*pose.z-p.x*pose.y);
    q+=vec2(dot(angle,local-p.xz),dot(vec2(-angle.y,angle.x),local-p.xz));
    q+=center;
    h+=pose.x;
  }
  vec2 screen=vec2((q.x-q.y)*24.,(q.x+q.y)*12.-h*24.);
  gl_Position=vec4(screen*view.xy+view.zw,-(q.x+q.y+h)*.012,1.);
  color=mix(tint,vec3(.07,.21,.24),freight.w);
}`;
const fragmentShader = `
precision mediump float;
varying lowp vec3 color;
void main(){gl_FragColor=vec4(color,1.);}`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

// One GL context per island visit. Walking uses small actor buffers without
// invalidating the terrain mesh, including when calling another companion.
export function createIslandView(onLoss) {
  if (!globalThis.document?.createElement || !window.requestAnimationFrame) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'island-mesh';
  canvas.setAttribute('aria-hidden', 'true');
  let gl;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = gl.createProgram();
    const vs = compile(gl, gl.VERTEX_SHADER, vertexShader),
      fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const loc = (name) => gl.getUniformLocation(program, name);
    const uniforms = Object.fromEntries(
      ['view', 'pose', 'angle', 'time', 'center', 'arrival', 'freight'].map((k) => [k, loc(k)])
    );
    const attributes = ['point', 'tint', 'effect'].map((name) => gl.getAttribLocation(program, name));
    const buffers = [gl.createBuffer(), gl.createBuffer()],
      counts = [0, 0];
    const upload = (i, data) => {
      if (!buffers[i]) buffers[i] = gl.createBuffer();
      counts[i] = data.length / 7;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    };
    const draw = (i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      attributes.forEach((loc, index) => {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, index === 2 ? 1 : 3, gl.FLOAT, false, 28, index * 12);
      });
      gl.drawArrays(gl.TRIANGLES, 0, counts[i]);
    };
    upload(1, rabbitMesh());
    let closeUp = null, started = 0, baseView;
    // The station uses the same projection, program and canvas. Only its
    // small foreground geometry is updated on a move, never the island.
    function setCargo(snapshot) {
      if (disposed || !stage) return;
      closeUp = snapshot;
      if (snapshot) {
        upload(2, snapshot.vertices);
        started = performance.now();
      }
      refresh(camera);
    }
    function paintCargo(now) {
      const { unit, cx, cy, motion } = closeUp;
      const sx = 2 * unit / (24 * Math.SQRT2 * stage.clientWidth);
      const sy = -2 * .64 * unit / (12 * Math.SQRT2 * stage.clientHeight);
      const t = reduced || !motion ? 1 : Math.min(1, Math.max(0, (now - started) / motion.duration));
      const left = 1 - t * t * (3 - 2 * t);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.angle, Math.SQRT1_2, Math.SQRT1_2);
      gl.uniform4f(uniforms.view, sx, sy, 2 * cx / stage.clientWidth - 1, 1 - 2 * cy / stage.clientHeight - 276 * sy);
      gl.uniform4f(uniforms.freight, left * (motion?.dx || 0), left * (motion?.dz || 0), Math.sin(t * Math.PI) * (motion?.lift || 0), 0);
      draw(2);
      gl.uniform2f(uniforms.angle, ...baseView.angle);
      gl.uniform4f(uniforms.view, ...baseView.view);
      gl.uniform4f(uniforms.freight, 0, 0, 0, 0);
    }
    let stage = null,
      walking,
      heights,
      reduced = false,
      camera,
      actor,
      move;
    let frame = 0,
      previous = 0,
      journey = null,
      disposed = false;
    let firstEffect = 0,
      arrivedAt = 0;
    let friend = null, friendButton, friendKey, occupied;
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      journey = null;
      closeUp = null;
      friendButton = null;
      stage = null;
    }
    function lost() {
      if (disposed) return;
      dispose();
      onLoss();
    }
    canvas.addEventListener('webglcontextlost', lost);
    function dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      for (const buffer of buffers) if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    function attach(node, options) {
      if (disposed) return;
      const { scene, walk, position } = options;
      stage = node;
      actor = { ...position };
      move = options.onPosition;
      reduced = options.reduced;
      if (heights !== scene.heights) {
        heights = scene.heights;
        upload(0, scene.vertices);
      }
      firstEffect = !reduced && walk ? regionalRewards.get(options.reward)?.effect || 0 : 0;
      arrivedAt = performance.now();
      walking = walk;
      friend = options.friend;
      occupied = options.occupied;
      if (friend) {
        const { kind, color, stage: age, tree, name } = friend;
        const key = [kind, color, age, tree, heights[10][9]].join(':');
        if (key !== friendKey) {
          upload(3, memoryTree(heights, friend));
          if (kind && kind !== 'egg') upload(4, companionBody(friend));
          friendKey = key;
        }
        friendButton = stage.parentElement.querySelector('[data-act=adventure-egg]');
        if (friendButton) {
          friendButton.dataset.friend = kind || 'tree';
          friendButton.querySelector('span').textContent = kind === 'egg' ? 'Trứng lạ' : name || (kind ? 'Bạn nhỏ' : 'Cây Thế Giới');
        }
      }
      actor.z = heights[actor.x][actor.y];
      move(actor);
      stage.prepend(canvas);
      refresh(options.camera);
    }
    function refresh(nextCamera) {
      if (!stage) return;
      const w = stage.clientWidth,
        h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const iw = Math.round(w * dpr),
        ih = Math.round(h * dpr);
      if (canvas.width !== iw || canvas.height !== ih) {
        canvas.width = iw;
        canvas.height = ih;
        gl.viewport(0, 0, iw, ih);
      }
      camera = { ...nextCamera };
      const { focus, viewBox, angle, view } = cameraFrame(w, h, walking, camera);
      baseView = { angle, view, focus, w, h };
      stage.querySelector('svg').setAttribute('viewBox', viewBox);
      gl.uniform2f(uniforms.angle, ...angle);
      gl.uniform4f(uniforms.view, ...view);
      if (walking) {
        const pins = [...stage.parentElement.querySelectorAll('[data-landmark]')];
        const markers = pins.map((el) => ({
          id: el.dataset.landmark,
          selected: el.getAttribute('aria-pressed') === 'true',
        }));
        const layout = landmarkLayout(markers, w, h, focus, heights, camera);
        pins.forEach((el, i) => {
          const slot = layout[i];
          el.hidden = !slot;
          if (!slot) return;
          el.style.left = slot.left + 'px';
          el.style.top = slot.top + 'px';
          el.style.setProperty('--pin-x', slot.offset + 'px');
        });
      }
      paint(performance.now());
    }
    function paint(now) {
      if (!stage || !camera || !stage.isConnected || gl.isContextLost()) return;
      previous = now;
      let { x, y, z } = actor,
        yaw = Math.PI / 4 - (camera.rotation * Math.PI) / 2;
      if (journey) {
        const { path, start, arrive } = journey;
        const step = reduced ? path.length : Math.max(0, (now - start) / Math.min(155, 2000 / path.length));
        if (step >= path.length - 1) {
          Object.assign(actor, path.at(-1));
          move(actor);
          journey = null;
          stage.querySelector('[data-route]')?.remove();
          arrive();
          return;
        }
        const a = path[Math.floor(step)],
          b = path[Math.floor(step) + 1],
          f = step % 1;
        const dx = b.x - a.x,
          dy = b.y - a.y;
        x = a.x + dx * f;
        y = a.y + dy * f;
        z = a.z + (b.z - a.z) * f + 0.35 * Math.sin(f * Math.PI);
        yaw = Math.atan2(dx, dy);
        Object.assign(actor, a);
        move(actor);
      } else if (!reduced) z += 0.035 * (1 + Math.sin(now / 440));
      if (closeUp?.sky) {
        const rgb = parseInt(closeUp.sky.slice(1), 16);
        gl.clearColor((rgb >> 16)/255, ((rgb >> 8)&255)/255, (rgb&255)/255, 1);
      } else gl.clearColor(0.32, 0.8, 0.86, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const progress = Math.min(1, (now - arrivedAt) / 1350);
      gl.uniform2f(uniforms.arrival, progress < 1 ? firstEffect : 0, progress);
      gl.uniform1f(uniforms.time, reduced ? 0 : now / 1000);
      gl.uniform4f(uniforms.pose, z, Math.sin(yaw), Math.cos(yaw), 1);
      const angle = (-camera.rotation * Math.PI) / 2,
        c = Math.cos(angle),
        s = Math.sin(angle);
      gl.uniform2f(uniforms.center, x * c + y * s, y * c - x * s);
      if (closeUp) gl.uniform4f(uniforms.freight, 0, 0, 0, .57);
      if (!closeUp?.sky) draw(0);
      if (closeUp) paintCargo(now);
      else if (walking) {
        if (friend) {
          draw(3);
          let point = {x:10, y:9, z:heights[10][9]};
          if (friend.kind && friend.kind !== 'egg') {
            point = followerPosition({x,y,z}, camera.rotation, heights, occupied);
            const a = Math.PI / 4 + angle;
            gl.uniform4f(uniforms.pose, point.z, Math.sin(a), Math.cos(a), 1);
            gl.uniform2f(uniforms.center, point.x*c + point.y*s, point.y*c - point.x*s);
            draw(4);
            gl.uniform4f(uniforms.pose, z, Math.sin(yaw), Math.cos(yaw), 1);
            gl.uniform2f(uniforms.center, x*c + y*s, y*c - x*s);
          }
          if (friendButton) projectFriend(friendButton, point, camera, baseView.focus, baseView.w, baseView.h);
        }
        // Keep the explorer visible when crossing a tall plant or walking behind a roof.
        gl.clear(gl.DEPTH_BUFFER_BIT);
        draw(1);
      }
      if (!reduced && !frame && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      if (!stage || !stage.isConnected || document.hidden) return;
      const moving = journey || (closeUp?.motion && now - started < closeUp.motion.duration) || (firstEffect && now - arrivedAt < 1400);
      if (now - previous >= (moving ? 30 : 90)) paint(now);
      else frame = requestAnimationFrame(tick);
    }
    function go(point, approach, arrive) {
      if (!walking || !heights) return false;
      const path = walkRoute(heights, actor, point, approach);
      if (!path) return false;
      const map = stage.querySelector('[data-camera-world]');
      map?.querySelector('[data-route]')?.remove();
      if (!reduced && path.length > 1) {
        const points = path
          .map((tile) => {
            const p = project(tile.x, tile.y, tile.z - 1, camera.rotation);
            return [p.x, p.y].join(',');
          })
          .join(' ');
        map?.insertAdjacentHTML(
          'beforeend',
          `<polyline data-route="" points="${points}" fill="none" pointer-events="none" stroke="#fff9cb" stroke-width="6" stroke-linecap="round" stroke-dasharray=".1 12"/>`
        );
      }
      if (journey) {
        if (near(journey.path.at(-1), path.at(-1)) === 0) return true;
        journey = null;
      }
      if (reduced || path.length < 2) {
        Object.assign(actor, path.at(-1));
        move(actor);
        arrive();
      } else {
        journey = { path, start: performance.now(), arrive };
        paint(performance.now());
      }
      return true;
    }
    function pauseWalk() {
      if (!journey) return;
      journey = null;
      stage?.querySelector('[data-route]')?.remove();
      if (stage) stage.dataset.rabbit = [actor.x,actor.y].join(',');
    }
    function setReduced(value) {
      if (disposed || reduced === value) return;
      reduced = value;
      if (reduced) {
        cancelAnimationFrame(frame);
        frame = firstEffect = 0;
        if (closeUp?.motion) closeUp = { ...closeUp, motion: null };
      }
      // Finish an in-flight walk (including its arrival callback), or
      // restart the single RAF loop without replacing the WebGL context.
      paint(performance.now());
    }
    return { attach, stop, dispose, go, refresh, setCargo, pauseWalk, setReduced };
  } catch {
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
}
