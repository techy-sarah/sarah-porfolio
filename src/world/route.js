import { CatmullRomCurve3, Vector3 } from "three";

export const EYE = 2.3;
export const DEPTH = -16;
export const VIEW = 9; // distance from a stop to the thing on show
const STEP = 24;

// Builds the walking path: it weaves past each subject, drops down the
// rabbit hole for the stack, then climbs back out to the contact stop.
export function buildRoute(stops) {
  const pts = [new Vector3(0, EYE, 6)];
  const stations = [];
  let z = 0;
  let side = 1;
  let hole;
  let exit;
  stops.forEach((stop, i) => {
    if (stop.kind === "stack") {
      hole = new Vector3(0, 0, z + STEP - 27.5);
      const h = hole.z;
      pts.push(new Vector3(0, EYE, h + 7), new Vector3(0, EYE - 0.2, h + 2.4));
      pts.push(new Vector3(0, -5, h - 0.4), new Vector3(0, -12, h - 1.6));
      z = h - 13;
      const cam = new Vector3(0, DEPTH, z);
      pts.push(new Vector3(0, DEPTH, h - 6), cam);
      stations.push({ ...stop, cam, side: 1, subject: new Vector3(3.8, DEPTH, z - VIEW) });
      pts.push(new Vector3(0, DEPTH + 0.4, z - 10), new Vector3(0, -12.5, z - 19));
      pts.push(new Vector3(0, -6, z - 21), new Vector3(0, 0, z - 21.8), new Vector3(0, EYE, z - 27));
      exit = new Vector3(0, 0, z - 21.4);
      z -= 36;
      side = -1;
      return;
    }
    const cam = new Vector3(0, EYE, z);
    stations.push({ ...stop, cam, side, subject: new Vector3(side * 3.4, 0, z - VIEW) });
    pts.push(cam);
    if (i < stops.length - 1) {
      pts.push(new Vector3(-side * 2.6, EYE, z - 7), new Vector3(-side * 3, EYE, z - 13));
    } else {
      pts.push(new Vector3(0, EYE, z - 3));
    }
    z -= STEP;
    side = -side;
  });

  const curve = new CatmullRomCurve3(pts, false, "centripetal");
  curve.arcLengthDivisions = 1500;
  const length = curve.getLength();
  const samples = curve.getSpacedPoints(1500);
  for (const s of stations) {
    let best = Infinity;
    samples.forEach((p, i) => {
      const d = p.distanceToSquared(s.cam);
      if (d < best) {
        best = d;
        s.u = i / 1500;
      }
    });
  }
  return { curve, length, samples, stations, hole, exit };
}
