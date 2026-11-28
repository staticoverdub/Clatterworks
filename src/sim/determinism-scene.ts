// A small contraption used to check that Box2D gives bit-identical results.
// Works in Node and the browser: pass in an initialised box2d3-wasm module.
// Units: metres. 1 grid cell = 0.25 m.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Box2D = any;

export interface SceneResult {
  hash: string;
  steps: number;
  samples: number[]; // final x, y, angle of every dynamic body
}

const STEP = 1 / 60;
const SUBSTEPS = 4;

export function runDeterminismScene(b2: Box2D, steps = 600): SceneResult {
  const worldDef = b2.b2DefaultWorldDef();
  worldDef.gravity.Set(0, -10);
  const world = b2.b2CreateWorld(worldDef);
  worldDef.delete();

  const dynamics: any[] = [];

  function body(type: 'static' | 'dynamic', x: number, y: number, angle = 0, bullet = false) {
    const def = b2.b2DefaultBodyDef();
    def.type = type === 'static' ? b2.b2BodyType.b2_staticBody : b2.b2BodyType.b2_dynamicBody;
    def.position.Set(x, y);
    const rot = b2.b2MakeRot(angle);
    def.rotation = rot;
    rot.delete();
    def.isBullet = bullet;
    const id = b2.b2CreateBody(world, def);
    def.delete();
    if (type === 'dynamic') dynamics.push(id);
    return id;
  }

  function box(bodyId: any, hw: number, hh: number, friction = 0.6, restitution = 0) {
    const sd = b2.b2DefaultShapeDef();
    sd.material.friction = friction;
    sd.material.restitution = restitution;
    const poly = b2.b2MakeBox(hw, hh);
    b2.b2CreatePolygonShape(bodyId, sd, poly);
    poly.delete();
    sd.delete();
  }

  function circle(bodyId: any, r: number, restitution = 0.2, density = 1) {
    const sd = b2.b2DefaultShapeDef();
    sd.material.restitution = restitution;
    sd.density = density;
    const c = new b2.b2Circle();
    c.radius = r;
    b2.b2CreateCircleShape(bodyId, sd, c);
    c.delete();
    sd.delete();
  }

  // Floor and a tilted ramp. Angles are fixed 15° steps, as in the editor.
  const deg15 = Math.PI / 12;
  box(body('static', 0, -0.25), 10, 0.25);
  box(body('static', -3, 3, -deg15 * 1), 2, 0.1);

  // A bouncy ball dropped onto the ramp, and a fast "bullet" ball.
  circle(body('dynamic', -4.5, 5), 0.3, 0.6);
  const fast = body('dynamic', 6, 0.4, 0, true);
  circle(fast, 0.15, 0.1, 4);
  const v = new b2.b2Vec2(-25, 0);
  b2.b2Body_SetLinearVelocity(fast, v);
  v.delete();

  // A row of dominoes.
  for (let i = 0; i < 8; i++) box(body('dynamic', -0.5 + i * 0.45, 0.5), 0.06, 0.5, 0.5);

  // A motorised wheel (stand-in for the hamster wheel) with a box resting on it.
  const anchor = body('static', 3.5, 2);
  const wheel = body('dynamic', 3.5, 2);
  circle(wheel, 0.8, 0, 2);
  const jd = b2.b2DefaultRevoluteJointDef();
  jd.base.bodyIdA = anchor;
  jd.base.bodyIdB = wheel;
  jd.enableMotor = true;
  jd.motorSpeed = -3;
  jd.maxMotorTorque = 200;
  b2.b2CreateRevoluteJoint(world, jd);
  jd.delete();
  box(body('dynamic', 3.5, 3.2), 0.25, 0.25, 0.9);

  for (let i = 0; i < steps; i++) b2.b2World_Step(world, STEP, SUBSTEPS);

  const samples: number[] = [];
  for (const id of dynamics) {
    const p = b2.b2Body_GetPosition(id);
    const r = b2.b2Body_GetRotation(id);
    samples.push(p.x, p.y, b2.b2Rot_GetAngle(r));
    p.delete();
    r.delete();
  }
  b2.b2DestroyWorld(world);

  return { hash: hashFloats(samples), steps, samples };
}

// FNV-1a over the exact float32 bits, so any 1-bit difference changes the hash.
export function hashFloats(values: number[]): string {
  const f = new Float32Array(values);
  const bytes = new Uint8Array(f.buffer);
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
