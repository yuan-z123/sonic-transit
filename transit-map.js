import * as T from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';

const radians = degrees => degrees * Math.PI / 180;
function globePoint(lat, lon, radius = 1) {
  const phi = radians(lat), theta = radians(lon);
  return new T.Vector3(Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)).multiplyScalar(radius);
}

class RouteArc extends T.Curve {
  constructor(from, to) {
    super();
    this.from = globePoint(...from);
    this.to = globePoint(...to);
    this.angle = this.from.angleTo(this.to);
    this.axis = this.from.clone().cross(this.to);
    if (this.axis.lengthSq() < 1e-12) this.axis.crossVectors(this.from, new T.Vector3(0, 1, 0));
    this.axis.normalize();
  }

  getPoint(t, target = new T.Vector3()) {
    return target.copy(this.from).applyAxisAngle(this.axis, this.angle * t)
      .multiplyScalar(1.014 + Math.sin(t * Math.PI) * (.035 + this.angle * .054));
  }
}

export class TransitMap {
  constructor(root, cities, onPick) {
    this.root = root;
    this.cities = cities;
    this.onPick = onPick;
    this.stage = root.querySelector('.globe-stage');
    this.panel = root.querySelector('[data-globe-info]');
    this.readout = root.querySelector('[data-route-readout]');
    this.markers = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.panel.querySelector('button').onclick = () => {
      const selected = this.selectedFuture;
      this.closePanel();
      if (selected && !selected.hidden) selected.focus();
    };
    root.addEventListener('toggle', () => {
      if (root.open) {
        if (!this.started) this.initialize();
        else {
          this.resize();
          this.start();
        }
      } else {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
      }
    });
    if (location.hash === '#' + root.id) root.open = true;
    if (root.open) this.initialize();
  }

  initialize() {
    this.started = true;
    const canvas = this.stage.querySelector('canvas');
    try {
      this.renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
    } catch {
      const status = this.root.querySelector('[data-globe-status]');
      status.textContent = 'Globe unavailable. Use the station dropdowns to choose your route.';
      status.hidden = false;
      return;
    }
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(36, 1, .01, 20);
    this.camera.position.set(0, .5, 3.9);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = .083;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 7;
    this.controls.autoRotateSpeed = .31;
    this.controls.addEventListener('start', () => {
      this.dragging = true;
      this.viewTarget = null;
      this.closePanel();
    });
    this.controls.addEventListener('end', () => {
      this.dragging = false;
      this.lastInput = performance.now();
    });
    this.stage.addEventListener('pointerleave', () => {this.lastInput = performance.now();});
    this.stage.addEventListener('pointerenter', () => {this.lastInput = performance.now();});
    this.addEarth();
    for (const [code, city] of Object.entries(this.cities)) this.addMarker(code, city, false);
    for (const [code, city] of Object.entries(transitAssets.futureStations)) {
      if (!this.cities[code]) this.addMarker(code, city, true);
    }
    this.drawRoute();
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.stage);
    this.visibility = new IntersectionObserver(([entry]) => {
      this.offscreen = !entry.isIntersecting;
      if (entry.isIntersecting) this.start();
    });
    this.visibility.observe(this.stage);
    this.lastInput = performance.now();
    this.start();
  }

  addEarth() {
    const sphere = new T.SphereGeometry(1, 72, 48);
    const glass = new T.ShaderMaterial({
      vertexShader:`varying vec3 n; varying vec3 p; void main(){
        n=normalize(normalMatrix*normal); vec4 v=modelViewMatrix*vec4(position,1.);
        p=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec3 n; varying vec3 p; void main(){
        vec3 normal=normalize(n);float near=clamp(dot(normal,normalize(-p)),0.,1.);
        float rim=pow(1.-near,2.7);
        float studio=pow(max(0.,dot(normal,normalize(vec3(-.57,.62,.62)))),4.);
        vec3 tint=mix(vec3(.27,.65,.76),vec3(.68,.52,.77),smoothstep(-.8,.7,normal.x));
        gl_FragColor=vec4(vec3(.023,.074,.118)+tint*(rim*.62+studio*.20),.92);
      }`,
      transparent:true
    });
    this.scene.add(new T.Mesh(sphere, glass));
    const atmosphere = new T.ShaderMaterial({
      side:T.BackSide, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      vertexShader:`varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);p=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec3 n,p;void main(){float a=pow(1.-abs(dot(normalize(n),normalize(-p))),5.);
        gl_FragColor=vec4(mix(vec3(.35,.73,.9),vec3(.72,.53,.86),smoothstep(-.5,.65,n.x)),a*.22);}`
    });
    const shell = new T.Mesh(sphere, atmosphere);
    shell.scale.setScalar(1.057);
    this.scene.add(shell);
    const grid = [];
    for (let lat=-75;lat<=75;lat+=15) {
      grid.push(Array.from({length:121},(_,i)=>[i*3-180,lat]));
    }
    for (let lon=-180;lon<180;lon+=15) {
      grid.push(Array.from({length:61},(_,i)=>[lon,i*3-90]));
    }
    this.addLines(grid, 0x75cee1, .22, 1.002);
    fetch(assetURL('assets/geography/coastlines.json')).then(response => {
      if (!response.ok) throw Error('Coastline file unavailable');
      return response.json();
    }).then(lines => this.addLines(lines, 0xc6f1f6, .78, 1.004)).catch(() => {
      const status = this.root.querySelector('[data-globe-status]');
      status.textContent = 'Coastlines unavailable.';
      status.hidden = false;
    });
  }

  addLines(lines, color, opacity, radius) {
    const vertices = [];
    for (const line of lines) {
      let previous;
      for (const [lon, lat] of line) {
        const point = globePoint(lat, lon, radius);
        if (previous) vertices.push(...previous.toArray(), ...point.toArray());
        previous = point;
      }
    }
    const geometry = new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    this.scene.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color,opacity,transparent:true})));
  }

  addMarker(code, city, future) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'globe-marker';
    button.dataset.station = code;
    button.hidden = true;
    button.setAttribute('aria-label', city.name + (future ? ', uncharted station' : ' station'));
    const label = document.createElement('span');
    label.textContent = city.name;
    button.append(label);
    if (future) {
      button.dataset.future = '';
      button.setAttribute('aria-expanded','false');
    }
    button.onclick = () => {
      if (button.hidden) return;
      this.lastInput = performance.now();
      this.closePanel();
      if (future) {
        this.selectedFuture = button;
        button.setAttribute('aria-expanded','true');
        this.panel.querySelector('[data-future-name]').textContent = city.name;
        this.panel.querySelector('[data-future-message]').textContent = city.message;
        this.panel.hidden = false;
      } else {
        this.onPick(code, this.root.querySelector('input:checked').value);
      }
    };
    this.root.querySelector('[data-globe-markers]').append(button);
    this.markers.push({code,button,future,position:globePoint(...city.coordinates,1.012)});
  }

  closePanel() {
    this.selectedFuture?.setAttribute('aria-expanded','false');
    this.selectedFuture = null;
    this.panel.hidden = true;
  }

  update(origin,destination) {
    if (this.origin === origin && this.destination === destination) return;
    this.origin = origin;
    this.destination = destination;
    const from = this.cities[origin], to = this.cities[destination];
    this.readout.textContent = from.name + ' → ' + to.name + ' · ' + Math.round(journeyDistance(from,to)).toLocaleString() + ' km';
    if (this.scene) this.drawRoute();
  }

  drawRoute() {
    if (!this.origin || !this.destination) return;
    const from = this.cities[this.origin], to = this.cities[this.destination];
    this.arc = new RouteArc(from.coordinates,to.coordinates);
    if (!this.pulse) {
      this.pulse = new T.Mesh(new T.SphereGeometry(.016,12,8),new T.MeshBasicMaterial({color:0xffedf9}));
      this.scene.add(this.pulse);
    }
    if (this.route) {
      this.scene.remove(this.route);
      for (const mesh of this.route.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
    this.route = new T.Group();
    for (const [radius,color,opacity] of [[.0045,0xc4fff5,1],[.012,0x78dcff,.22],[.022,0xaebeff,.075]]) {
      this.route.add(new T.Mesh(new T.TubeGeometry(this.arc,88,radius,6,false),
        new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1})));
    }
    this.scene.add(this.route);
    for (const {code,button} of this.markers) {
      if (code === this.origin) button.dataset.endpoint = 'departure';
      else if (code === this.destination) button.dataset.endpoint = 'arrival';
      else delete button.dataset.endpoint;
    }
    this.viewTarget = this.arc.getPoint(.5).normalize();
    if (this.reduced.matches || !this.frame) {
      const distance = this.controls.getDistance();
      this.camera.position.copy(this.viewTarget).multiplyScalar(distance);
      this.controls.update();
      this.viewTarget = null;
    }
    this.lastInput = performance.now();
  }

  resize() {
    if (!this.renderer) return;
    const {clientWidth:w,clientHeight:h} = this.stage;
    if (!w || !h) return;
    this.renderer.setSize(w,h,false);
    this.camera.aspect = w/h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.frame || !this.renderer || !this.root.open || this.offscreen) return;
    this.frame = requestAnimationFrame(time => this.render(time));
  }

  render(time) {
    this.frame = 0;
    if (!this.root.open || this.offscreen) return;
    const dt = Math.min((time - (this.previousTime ?? time))/1000,.05);
    this.previousTime = time;
    if (this.viewTarget && !this.dragging) {
      const distance = this.camera.position.length();
      const current = this.camera.position.clone().normalize();
      const turn = new T.Quaternion().setFromUnitVectors(current,this.viewTarget);
      current.applyQuaternion(new T.Quaternion().slerp(turn,1-Math.exp(-dt*3.1)));
      this.camera.position.copy(current).multiplyScalar(distance);
      if (current.angleTo(this.viewTarget)<.008) this.viewTarget = null;
      this.lastInput = time;
    }
    this.controls.autoRotate = !this.reduced.matches && !this.dragging && !this.viewTarget &&
      !this.stage.matches(':hover, :focus-within') && !this.selectedFuture && time-this.lastInput>2200;
    this.controls.update(dt);
    if (this.arc) this.arc.getPoint(this.reduced.matches ? .5 : (time / 3600) % 1, this.pulse.position);
    const cameraDirection = this.camera.position.clone().normalize();
    const horizon = 1.018 / this.camera.position.length();
    const projected = new T.Vector3();
    for (const {position,button} of this.markers) {
      projected.copy(position).project(this.camera);
      button.hidden = position.dot(cameraDirection)<horizon || Math.abs(projected.x)>.97 || Math.abs(projected.y)>.96;
      if (!button.hidden) {
        button.style.left = (projected.x*.5+.5)*100+'%';
        button.style.top = (.5-projected.y*.5)*100+'%';
      }
    }
    if (this.selectedFuture?.hidden) this.closePanel();
    this.renderer.render(this.scene,this.camera);
    this.start();
  }
}
