import * as CANNON from 'cannon-es';
import type { PropId } from '../types';
import {
  DESK_DEPTH,
  DESK_THICKNESS,
  DESK_TOP_Y,
  DESK_WIDTH,
  PROP_CATALOG,
  TRASH_BIN_POS,
} from './deskCatalog';

export interface PhysicsBodyTransform {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

export class DeskPhysicsWorld {
  public readonly world: CANNON.World;
  public readonly bodies = new Map<PropId, CANNON.Body>();
  private grabbedId: PropId | null = null;
  private grabTarget = new CANNON.Vec3();
  private lastGrabTarget = new CANNON.Vec3();
  private grabVelocity = new CANNON.Vec3();
  private onImpact?: (propId: PropId, speed: number) => void;
  private lastImpactTime = 0;

  constructor(onImpact?: (propId: PropId, speed: number) => void) {
    this.onImpact = onImpact;
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
    });
    this.world.broadphase = new CANNON.NaiveBroadphase();
    (this.world.solver as CANNON.GSSolver).iterations = 8;
    this.world.allowSleep = true;

    const defaultMat = new CANNON.Material('default');
    const contactMat = new CANNON.ContactMaterial(defaultMat, defaultMat, {
      friction: 0.48,
      restitution: 0.22,
    });
    this.world.addContactMaterial(contactMat);
    this.world.defaultContactMaterial = contactMat;

    this.buildStaticEnvironment(defaultMat);
    this.buildDynamicProps(defaultMat);
  }

  private buildStaticEnvironment(material: CANNON.Material) {
    // Floor at Y = 0
    const floor = new CANNON.Body({ mass: 0, material });
    floor.addShape(new CANNON.Plane());
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(floor);

    // Back wall at Z = -0.52 so thrown objects bounce back cleanly inside the room
    const backWall = new CANNON.Body({ mass: 0, material });
    backWall.addShape(new CANNON.Box(new CANNON.Vec3(3.0, 2.0, 0.08)));
    backWall.position.set(0, 1.4, -0.58);
    this.world.addBody(backWall);

    // Side walls to keep objects within reachable room bounds
    const leftWall = new CANNON.Body({ mass: 0, material });
    leftWall.addShape(new CANNON.Box(new CANNON.Vec3(0.08, 2.0, 2.5)));
    leftWall.position.set(-1.95, 1.4, 0.5);
    this.world.addBody(leftWall);

    const rightWall = new CANNON.Body({ mass: 0, material });
    rightWall.addShape(new CANNON.Box(new CANNON.Vec3(0.08, 2.0, 2.5)));
    rightWall.position.set(1.95, 1.4, 0.5);
    this.world.addBody(rightWall);

    // Desk tabletop slab
    const deskTop = new CANNON.Body({ mass: 0, material });
    deskTop.addShape(
      new CANNON.Box(new CANNON.Vec3(DESK_WIDTH / 2, DESK_THICKNESS / 2, DESK_DEPTH / 2)),
    );
    deskTop.position.set(0, DESK_TOP_Y - DESK_THICKNESS / 2, 0);
    this.world.addBody(deskTop);

    // Desk left pedestal (drawers)
    const leftPedestal = new CANNON.Body({ mass: 0, material });
    leftPedestal.addShape(new CANNON.Box(new CANNON.Vec3(0.21, (DESK_TOP_Y - DESK_THICKNESS) / 2, 0.36)));
    leftPedestal.position.set(-DESK_WIDTH / 2 + 0.24, (DESK_TOP_Y - DESK_THICKNESS) / 2, -0.02);
    this.world.addBody(leftPedestal);

    // Desk right side panel
    const rightLeg = new CANNON.Body({ mass: 0, material });
    rightLeg.addShape(new CANNON.Box(new CANNON.Vec3(0.03, (DESK_TOP_Y - DESK_THICKNESS) / 2, 0.36)));
    rightLeg.position.set(DESK_WIDTH / 2 - 0.05, (DESK_TOP_Y - DESK_THICKNESS) / 2, -0.02);
    this.world.addBody(rightLeg);

    // Trash bin walls (hollow open-top box around TRASH_BIN_POS so items land inside!)
    const [tx, , tz] = TRASH_BIN_POS;
    const binRadius = 0.16;
    const binHeight = 0.36;
    const wallThick = 0.015;
    const binWalls: [number, number, number, number, number, number][] = [
      [tx - binRadius, binHeight / 2, tz, wallThick, binHeight / 2, binRadius],
      [tx + binRadius, binHeight / 2, tz, wallThick, binHeight / 2, binRadius],
      [tx, binHeight / 2, tz - binRadius, binRadius, binHeight / 2, wallThick],
      [tx, binHeight / 2, tz + binRadius, binRadius, binHeight / 2, wallThick],
    ];
    for (const [x, y, z, hx, hy, hz] of binWalls) {
      const b = new CANNON.Body({ mass: 0, material });
      b.addShape(new CANNON.Box(new CANNON.Vec3(hx, hy, hz)));
      b.position.set(x, y, z);
      this.world.addBody(b);
    }
  }

  private buildDynamicProps(material: CANNON.Material) {
    for (const spec of PROP_CATALOG) {
      const [hx, hy, hz] = spec.halfExtents;
      const body = new CANNON.Body({
        mass: spec.mass,
        material,
        linearDamping: 0.25,
        angularDamping: 0.38,
        sleepSpeedLimit: 0.08,
        sleepTimeLimit: 0.6,
      });
      body.addShape(new CANNON.Box(new CANNON.Vec3(hx, hy, hz)));
      body.position.set(spec.initialPos[0], spec.initialPos[1], spec.initialPos[2]);
      if (spec.initialRotY) {
        body.quaternion.setFromEuler(0, spec.initialRotY, 0);
      }

      body.addEventListener('collide', (ev: { contact: CANNON.ContactEquation }) => {
        if (!this.onImpact || this.grabbedId === spec.id) return;
        const speed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
        const now = Date.now();
        if (speed > 0.65 && now - this.lastImpactTime > 65) {
          this.lastImpactTime = now;
          this.onImpact(spec.id, speed);
        }
      });

      this.world.addBody(body);
      this.bodies.set(spec.id, body);
    }
  }

  public startGrab(id: PropId, worldPoint: { x: number; y: number; z: number }) {
    const body = this.bodies.get(id);
    if (!body) return;
    this.grabbedId = id;
    body.wakeUp();
    this.grabTarget.set(worldPoint.x, Math.max(0.08, worldPoint.y), worldPoint.z);
    this.lastGrabTarget.copy(this.grabTarget);
    this.grabVelocity.set(0, 0, 0);
  }

  public moveGrab(worldPoint: { x: number; y: number; z: number }, dt = 1 / 60) {
    if (!this.grabbedId) return;
    const clampedX = Math.max(-1.75, Math.min(1.75, worldPoint.x));
    const clampedY = Math.max(0.06, Math.min(1.85, worldPoint.y));
    const clampedZ = Math.max(-0.46, Math.min(1.45, worldPoint.z));
    this.lastGrabTarget.copy(this.grabTarget);
    this.grabTarget.set(clampedX, clampedY, clampedZ);
    const invDt = 1 / Math.max(0.008, dt);
    this.grabVelocity.set(
      (this.grabTarget.x - this.lastGrabTarget.x) * invDt,
      (this.grabTarget.y - this.lastGrabTarget.y) * invDt,
      (this.grabTarget.z - this.lastGrabTarget.z) * invDt,
    );
  }

  public endGrab() {
    if (!this.grabbedId) return;
    const body = this.bodies.get(this.grabbedId);
    if (body) {
      // Impart controlled release momentum so flicking tosses objects naturally
      const maxSpeed = 5.5;
      const vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.grabVelocity.x * 0.45));
      const vy = Math.max(-2.5, Math.min(4.2, this.grabVelocity.y * 0.4));
      const vz = Math.max(-maxSpeed, Math.min(maxSpeed, this.grabVelocity.z * 0.45));
      body.velocity.set(vx, vy, vz);
    }
    this.grabbedId = null;
  }

  public getGrabbedId(): PropId | null {
    return this.grabbedId;
  }

  public throwOffDesk(id: PropId, dirX = 0, dirZ = 1) {
    const body = this.bodies.get(id);
    if (!body) return;
    body.wakeUp();
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    body.position.y = Math.max(body.position.y, DESK_TOP_Y + 0.14);
    body.velocity.set(nx * 2.8 + (Math.random() - 0.5) * 0.9, 2.35, nz * 3.1);
    body.angularVelocity.set(
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.5) * 9,
    );
  }

  public tossIntoTrash(id: PropId) {
    const body = this.bodies.get(id);
    if (!body) return;
    body.wakeUp();
    const [tx, , tz] = TRASH_BIN_POS;
    // Lift high enough to clear CRT monitor & PC tower on the way to the trash bin
    const startY = Math.max(body.position.y + 0.15, DESK_TOP_Y + 0.56);
    body.position.y = startY;
    const flightTime = 0.72;
    // Compensate slightly for cannon-es linearDamping (0.25) so horizontal distance hits bin center
    const dampComp = 1.12;
    const vx = ((tx - body.position.x) / flightTime) * dampComp;
    const vz = ((tz - body.position.z) / flightTime) * dampComp;
    const targetY = 0.38;
    const vy = (targetY - startY + 0.5 * 9.82 * flightTime * flightTime) / flightTime;
    body.velocity.set(vx, vy, vz);
    body.angularVelocity.set(4.5, 3.2, -5.0);
  }

  public spinProp(id: PropId) {
    const body = this.bodies.get(id);
    if (!body) return;
    body.wakeUp();
    body.velocity.y = Math.max(body.velocity.y, 1.35);
    body.angularVelocity.set(1.5, 9.5, 1.2);
  }

  public sweepAllOffDesk() {
    for (const spec of PROP_CATALOG) {
      const body = this.bodies.get(spec.id);
      if (!body) continue;
      body.wakeUp();
      const sideBias = body.position.x >= 0 ? 1 : -1;
      const strength = spec.heavy ? 2.4 : 3.8;
      body.velocity.set(
        sideBias * (1.2 + Math.random() * 1.8),
        1.5 + Math.random() * 1.4,
        strength * (0.7 + Math.random() * 0.5),
      );
      body.angularVelocity.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 8,
      );
    }
  }

  public resetProp(id: PropId) {
    const spec = PROP_CATALOG.find((p) => p.id === id);
    const body = this.bodies.get(id);
    if (!spec || !body) return;
    body.wakeUp();
    body.position.set(spec.initialPos[0], spec.initialPos[1] + 0.015, spec.initialPos[2]);
    body.quaternion.setFromEuler(0, spec.initialRotY ?? 0, 0);
    body.velocity.set(0, 0, 0);
    body.angularVelocity.set(0, 0, 0);
  }

  public resetAll() {
    this.grabbedId = null;
    for (const spec of PROP_CATALOG) {
      this.resetProp(spec.id);
    }
  }

  public isPropOffDesk(id: PropId): boolean {
    const body = this.bodies.get(id);
    if (!body) return false;
    return body.position.y < DESK_TOP_Y - 0.15;
  }

  public isPropNearTower(id: PropId): boolean {
    const body = this.bodies.get(id);
    const tower = this.bodies.get('tower');
    if (!body || !tower) return false;
    const dx = body.position.x - tower.position.x;
    const dy = body.position.y - (tower.position.y + 0.08);
    const dz = body.position.z - (tower.position.z + 0.2);
    return Math.hypot(dx, dy, dz) < 0.34;
  }

  public step(dt: number) {
    const clampedDt = Math.min(dt, 0.05);
    if (this.grabbedId) {
      const body = this.bodies.get(this.grabbedId);
      if (body) {
        body.wakeUp();
        const k = 18;
        body.velocity.set(
          (this.grabTarget.x - body.position.x) * k,
          (this.grabTarget.y - body.position.y) * k,
          (this.grabTarget.z - body.position.z) * k,
        );
        body.angularVelocity.scale(0.82, body.angularVelocity);
      }
    }
    this.world.step(1 / 60, clampedDt, 3);

    // Safety floor clamp so nothing ever tunnels below floor
    for (const body of this.bodies.values()) {
      if (body.position.y < 0.015) {
        body.position.y = 0.015;
        if (body.velocity.y < 0) body.velocity.y *= -0.25;
      }
    }
  }

  public getTransform(id: PropId): PhysicsBodyTransform | null {
    const body = this.bodies.get(id);
    if (!body) return null;
    return {
      x: body.position.x,
      y: body.position.y,
      z: body.position.z,
      qx: body.quaternion.x,
      qy: body.quaternion.y,
      qz: body.quaternion.z,
      qw: body.quaternion.w,
    };
  }
}
