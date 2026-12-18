(function(){
'use strict';
// bundled for file:// (no ES modules)
const PIXI = window.PIXI;


// ===== curves/CurveType.js =====
function CurveType() {
    // Points along the curve
    this.curve = [];
    // Distance between a given point and the previous point
    this.curveDistance = [];
    // Number of points along this curve
    this.ncurve = 0;
    // Total distances of this curve
    this.totalDistance = 0;
}
CurveType.prototype.init = function init(approxLength) {
    // Subdivide the curve
    this.ncurve = Math.floor(approxLength/5) + 2;
    for (var i = 0; i < this.ncurve; i++) {
        this.curve.push(this.pointAt(i / (this.ncurve - 1)));
    }
    // Find distance of each point from the previous point
    for (var i = 0; i < this.ncurve; i++) {
        if (i === 0) {
            this.curveDistance.push(0);
        } else {
            var dx = this.curve[i].x - this.curve[i-1].x;
            var dy = this.curve[i].y - this.curve[i-1].y;
            this.curveDistance.push(Math.hypot(dx, dy));
            this.totalDistance += this.curveDistance[i];
        }
    }
};
try{ window.CurveType = typeof CurveType !== "undefined" ? CurveType : window.CurveType; }catch(e){}


// ===== curves/Curve.js =====
function Curve(hitObject) {
    this.hitObject = hitObject;
}
Curve.lerp = function lerp(a, b, t) {
    return a * (1 - t) + b * t;
}
try{ window.Curve = typeof Curve !== "undefined" ? Curve : window.Curve; }catch(e){}


// ===== curves/Bezier2.js =====
//import CurveType from './CurveType.js';

// Adapted from Bezier2.java from github://itdelatrisu/opsu
// NOTE: `_` (underscore) is a global from scripts/lib/underscore.js,
// loaded as a classic script before the game entry module.
function Bezier2(points) {
    CurveType.call(this);

    this.points = points;

    var approxLength = 0;
    for (var i = 0; i < points.length - 1; i++) {
        var x = points[i].x - points[i + 1].x;
        var y = points[i].y - points[i + 1].y;
        approxLength += Math.sqrt(x * x + y * y);
    }
    this.init(approxLength);
}
_.extend(Bezier2.prototype, CurveType.prototype);
// Instance methods
Bezier2.prototype.pointAt = function(t) {
    var c = { x: 0, y: 0 };
    var n = this.points.length - 1;
    for (var i = 0; i <= n; i++) {
        var b = Bezier2.bernstein(i, n, t);
        c.x += this.points[i].x * b;
        c.y += this.points[i].y * b;
    }
    return c;
}
// Static methods
Bezier2.bernstein = function bernstein(i, n, t) {
    return Bezier2.binomialCoefficient(n, i) * Math.pow(t, i) * Math.pow(1 - t, n - i);
}
Bezier2.binomialCoefficient = function binomialCoefficient(n, k) {
    if (k < 0 || k > n) {
        return 0;
    }
    if (k == 0 || k == n) {
        return 1;
    }
    k = Math.min(k, n - k);
    var c = 1;
    for (var i = 0; i < k; i++) {
        c = c * (n - i) / (i + 1);
    }
    return c;
}
try{ window.Bezier2 = typeof Bezier2 !== "undefined" ? Bezier2 : window.Bezier2; }catch(e){}


// ===== curves/CircumscribedCircle.js =====

//import { CURVE_POINTS_SEPERATION } from './EqualDistanceMultiCurve.js';

// Adapted from CircumscribedCircle.java @ github.com/itdelatrisu/opsu
function CircumscribedCircle(hit) {

        var start = { x: hit.x, y: hit.y };
        var mid = { x: hit.keyframes[0].x, y: hit.keyframes[0].y };
        var end = { x: hit.keyframes[1].x, y: hit.keyframes[1].y };

        // find the circle center
        var mida = vecmid(start, mid);
        var midb = vecmid(end, mid);
        var nora = nor(vecsub(mid, start));
        var norb = nor(vecsub(mid, end));
        var circleCenter = intersect(mida, nora, midb, norb);
        if (!circleCenter) return [];

        // find the angles relative to the circle center
        var startAngPoint = vecsub(start, circleCenter);
        var midAngPoint   = vecsub(mid, circleCenter);
        var endAngPoint   = vecsub(end, circleCenter);

        var startAng = Math.atan2(startAngPoint.y, startAngPoint.x);
        var midAng   = Math.atan2(midAngPoint.y, midAngPoint.x);
        var endAng   = Math.atan2(endAngPoint.y, endAngPoint.x);

        const TWO_PI = Math.PI * 2;
        const HALF_PI = Math.PI / 2;

        // find the angles that pass through midAng
        if (!isIn(startAng, midAng, endAng)) {
            if (Math.abs(startAng + TWO_PI - endAng) < TWO_PI && isIn(startAng + (TWO_PI), midAng, endAng))
                startAng += TWO_PI;
            else if (Math.abs(startAng - (endAng + TWO_PI)) < TWO_PI && isIn(startAng, midAng, endAng + (TWO_PI)))
                endAng += TWO_PI;
            else if (Math.abs(startAng - TWO_PI - endAng) < TWO_PI && isIn(startAng - (TWO_PI), midAng, endAng))
                startAng -= TWO_PI;
            else if (Math.abs(startAng - (endAng - TWO_PI)) < TWO_PI && isIn(startAng, midAng, endAng - (TWO_PI)))
                endAng -= TWO_PI;
            else
                throw "Cannot find angles between midAng.";
        }

        // find an angle with an arc length of pixelLength along this circle
        var radius = veclen(startAngPoint);
        var arcAng = Math.abs(startAng - endAng);
        let expectAng = hit.pixelLength / radius;
        if (arcAng > expectAng * 0.97) {
            // console.log("truncating arc to ", expectAng / arcAng);
            arcAng = expectAng; // truncate to given len
        }
        else {
            console.warn("[curve] P shorter than given", arcAng / expectAng);
        }

        // now use it for our new end angle
        endAng = (endAng > startAng) ? startAng + arcAng : startAng - arcAng;

        // calculate points
        var step = Math.floor(hit.pixelLength / CURVE_POINTS_SEPERATION);
        var curve = new Array(step + 1);

        var pointAt = function(t) {
            if (t > 1) t = 1;
            var ang = lerp(startAng, endAng, t);
            return {
                x: Math.cos(ang) * radius + circleCenter.x,
                y: Math.sin(ang) * radius + circleCenter.y,
                t: t,
            };
        };
        for (var i = 0; i < curve.length; i++) {
            curve[i] = pointAt(i / step);
        }

        // check total distance
        var l = 0;
        for (let i=1; i<curve.length; ++i) {
            let dx = curve[i].x - curve[i-1].x;
            let dy = curve[i].y - curve[i-1].y;
            l += Math.hypot(dx, dy);
        }
        return {curve: curve, pointAt: pointAt, totalDistance: l};
    }

    function lerp(a, b, t) {
        return a * (1 - t) + b * t;
    }

    function veclen(a) {
        return Math.sqrt(a.x * a.x + a.y * a.y);
    }

    function nor(a) {
        return { x: -a.y, y: a.x };
    }

    function vecsub(a, b)
    {
        return { x: a.x-b.x, y: a.y-b.y };
    }

    function vecmid(a, b)
    {
        return { x: (a.x+b.x)/2, y: (a.y+b.y)/2 };
    }

    function isIn(a, b, c) {
        return (b > a && b < c) || (b < a && b > c);
    }

    function intersect(a, ta, b, tb) {
        // xy = a + ta * t = b + tb * u
        // t =(b + tb*u -a)/ta
        //t(x) == t(y)
        //(b.x + tb.x*u -a.x)/ta.x = (b.y + tb.y*u -a.y)/ta.y
        // b.x*ta.y + tb.x*u*ta.y -a.x*ta.y = b.y*ta.x + tb.y*u*ta.x -a.y*ta.x
        // tb.x*u*ta.y - tb.y*u*ta.x= b.y*ta.x  -a.y*ta.x -b.x*ta.y +a.x*ta.y
        //u *(tb.x*ta.y - tb.y*ta.x) = (b.y-a.y)ta.x +(a.x-b.x)ta.y
        //u = ((b.y-a.y)ta.x +(a.x-b.x)ta.y) / (tb.x*ta.y - tb.y*ta.x);

        var des = tb.x * ta.y - tb.y * ta.x;
        if (Math.abs(des) < 0.00001) {
            console.warn("[curve] encountering straight P slider");
            return undefined;
        }
        var u = ((b.y - a.y) * ta.x + (a.x - b.x) * ta.y) / des;
        return { x: b.x + tb.x * u, y: b.y + tb.y * u };
    }
try{ window.CircumscribedCircle = typeof CircumscribedCircle !== "undefined" ? CircumscribedCircle : window.CircumscribedCircle; }catch(e){}


// ===== curves/EqualDistanceMultiCurve.js =====
//import Curve from './Curve.js';

const CURVE_POINTS_SEPERATION = 3;

// Adapted from EqualDistanceMultiCurve.java from github://itdelatrisu/opsu
class EqualDistanceMultiCurve {
    constructor(hit) {
        Curve.call(this, hit);
        this.ncurve = 0;
        this.startAngle = 0;
        this.endAngle = 0;
    }
    init(curves) {
        if (!curves || !curves.length || !curves[0] || !curves[0].curve || !curves[0].curve.length) {
            // Degenerate slider (e.g. all control points coincident):
            // collapse to the head position instead of throwing, so one
            // troll/corrupt slider can't make the whole map unloadable.
            const hx = (this.hitObject && this.hitObject.x) || 0;
            const hy = (this.hitObject && this.hitObject.y) || 0;
            this.ncurve = 1;
            this.curve = [{ x: hx, y: hy, t: 0 }, { x: hx, y: hy, t: 1 }];
            return;
        }
        var pixelLength = this.hitObject.pixelLength; // This is the expected value of length
        if (pixelLength < 0) console.error("osu curve: negative slider length");
        // number of segments, which have approximately same length
        var gridCount = Math.floor(pixelLength / CURVE_POINTS_SEPERATION) + 1;
        // Bezier-junction distances along the raw path. Path kinks live
        // exactly here, so they become resample vertices: otherwise a
        // resample chord straddles the kink and its wide quad overlaps
        // neighboring quads (visible as streaks/doubled regions).
        var junctions = [0];
        var acc = 0;
        for (var ci = 0; ci < curves.length; ++ci) {
            acc += curves[ci].totalDistance || 0;
            junctions.push(acc);
        }
        // sample distances: uniform grid plus exact kinks
        var dists = [];
        for (var i = 0; i <= gridCount; i++) dists.push(i * pixelLength / gridCount);
        for (var ji = 0; ji < junctions.length; ++ji) {
            var jd = junctions[ji];
            if (jd < 0 || jd > pixelLength) continue;
            var covered = false;
            for (var di = 0; di < dists.length; ++di) {
                if (Math.abs(dists[di] - jd) < 1e-6) { covered = true; break; }
            }
            if (!covered) dists.push(jd);
        }
        dists.sort(function (a, b) { return a - b; });

        this.curve = [];
        var distanceAt = 0; // accumulated length of new curve
        var curPoint = 0;
        var curCurveIndex = 0;
        var curCurve = curves[0]; // current pointer of raw curve array
        var lastCurve = curCurve.curve[0];
        var lastDistanceAt = 0;
        var exhausted = false;

        for (var si = 0; si < dists.length; ++si) {
            var prefDistance = dists[si]; // expected current accumulated length
            while (!exhausted && distanceAt < prefDistance) {
                lastDistanceAt = distanceAt;
                lastCurve = curCurve.curve[curPoint];
                curPoint++;

                if (curPoint >= curCurve.ncurve) {
                    if (curCurveIndex < curves.length - 1) {
                        curCurveIndex++;
                        curCurve = curves[curCurveIndex];
                        curPoint = 0;
                    } else {
                        curPoint = curCurve.ncurve - 1;
                        if (lastDistanceAt === distanceAt) {
                            if (distanceAt < pixelLength * 0.97) {
                                console.warn("[curve] L/B shorter than given", distanceAt / pixelLength);
                            }
                            // out of points even though the preferred distance hasn't been reached
                            exhausted = true;
                            break;
                        }
                    }
                }
                if (!exhausted) distanceAt += curCurve.curveDistance[curPoint];
            }
            if (exhausted) break;
            var thisCurve = curCurve.curve[curPoint];

            // linear interpolate between lastCurve & thisCurve
            // this can always be done when lastCurve != thisCurve, since lastCurve is always available
            // lastDistanceAt <= prefDistance <= distanceAt
            var t = prefDistance / pixelLength;
            if (lastCurve == thisCurve) {
                // copy (don't alias the raw point): raw Bezier points have
                // no `t`, and an undefined t becomes NaN in the slider
                // vertex buffer, breaking snake in/out clipping.
                this.curve.push({ x: thisCurve.x, y: thisCurve.y, t: t });
            }
            else {
                const EPSILON = 0.001;
                if (Math.abs(distanceAt - lastDistanceAt) < EPSILON) {
                    // Fall back to a simple average along this segment or re-use the previous point.
                    this.curve.push({
                        x: (lastCurve.x + thisCurve.x) / 2,
                        y: (lastCurve.y + thisCurve.y) / 2,
                        t: t
                    });
                } else {
                    // For more robust interpolation, consider using Catmull-Rom interpolation if neighboring points exist.
                    // For simplicity, using linear interpolation as a base here.
                    let u = (prefDistance - lastDistanceAt) / (distanceAt - lastDistanceAt);
                    this.curve.push({
                        x: Curve.lerp(lastCurve.x, thisCurve.x, u),
                        y: Curve.lerp(lastCurve.y, thisCurve.y, u),
                        t: t
                    });
                }
            }
        }
        if (!this.curve.length) {
            const hx = (this.hitObject && this.hitObject.x) || 0;
            const hy = (this.hitObject && this.hitObject.y) || 0;
            this.curve = [{ x: hx, y: hy, t: 0 }, { x: hx, y: hy, t: 1 }];
        }
        // segment count follows the actual points (kinks add a few)
        this.ncurve = this.curve.length - 1;
    }
    pointAt(t) {
        // binary search on curve parameter (points are not uniformly
        // spaced once kinks join the grid)
        if (!(t > 0)) {
            const p0 = this.curve[0];
            return { x: p0.x, y: p0.y };
        }
        const last = this.curve[this.curve.length - 1];
        if (t >= 1) return { x: last.x, y: last.y };
        let lo = 0, hi = this.curve.length - 1;
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (this.curve[mid].t <= t) lo = mid; else hi = mid;
        }
        const a = this.curve[lo], b = this.curve[hi];
        const span = b.t - a.t;
        const u = span > 1e-12 ? (t - a.t) / span : 0;
        return {
            x: Curve.lerp(a.x, b.x, u),
            y: Curve.lerp(a.y, b.y, u)
        };
    }
}
try{ window.CURVE_POINTS_SEPERATION = typeof CURVE_POINTS_SEPERATION !== "undefined" ? CURVE_POINTS_SEPERATION : window.CURVE_POINTS_SEPERATION; }catch(e){}
try{ window.EqualDistanceMultiCurve = typeof EqualDistanceMultiCurve !== "undefined" ? EqualDistanceMultiCurve : window.EqualDistanceMultiCurve; }catch(e){}


// ===== curves/LinearBezier.js =====
//import EqualDistanceMultiCurve from './EqualDistanceMultiCurve.js';
//import Bezier2 from './Bezier2.js';

class LinearBezier extends EqualDistanceMultiCurve {
    constructor(hit, line) {
        super(hit); // calls the EqualDistanceMultiCurve constructor

        let beziers = [];
        let points = [];
        let lastPoi = null;
        // Loop through keyframes (starting at -1 for the initial point)
        for (let i = -1; i < hit.keyframes.length; i++) {
            let tpoi = (i !== -1) ? hit.keyframes[i] : { x: hit.x, y: hit.y };
            if (line) {
                if (lastPoi !== null) {
                    points.push(tpoi);
                    beziers.push(new Bezier2(points));
                    points = [];
                }
            } else if (lastPoi !== null && tpoi.x === lastPoi.x && tpoi.y === lastPoi.y) {
                if (points.length >= 2) {
                    beziers.push(new Bezier2(points));
                }
                points = [];
            }
            points.push(tpoi);
            lastPoi = tpoi;
        }
        if (!line && points.length >= 2) {
            beziers.push(new Bezier2(points));
            points = [];
        }
        // Use the inherited init method to set up the curve.
        this.init(beziers);
    }
}
try{ window.LinearBezier = typeof LinearBezier !== "undefined" ? LinearBezier : window.LinearBezier; }catch(e){}


// ===== mods.js =====
// osu!standard gameplay-mod resolution and legacy-coordinate transforms.

const PLAYFIELD_HEIGHT = 384;

const RATE_MODS = [
    { flag: 'doubletime', rate: 1.5, preservePitch: true },
    { flag: 'nightcore', rate: 1.5, preservePitch: false },
    { flag: 'halftime', rate: 0.75, preservePitch: true },
    { flag: 'daycore', rate: 0.75, preservePitch: false },
];

// Persisted settings can predate the current exclusivity rules (or be edited
// by hand), so gameplay must still resolve to one valid combination. The UI
// order is also the defensive priority order.
function resolveGameplayMods(flags = {}) {
    const selected = RATE_MODS.find(mod => !!flags[mod.flag]) || null;
    const hardrock = !!flags.hardrock;
    // Match playerActions.js's deterministic priority for corrupt input
    // states: an explicit autoplay flag wins over the assisted input modes.
    const inputMode = flags.autoplay ? 'autoplay'
        : flags.relax ? 'relax'
        : flags.autopilot ? 'autopilot'
        : null;
    return {
        rateMod: selected ? selected.flag : null,
        playbackRate: selected ? selected.rate : 1,
        preservePitch: selected ? selected.preservePitch : true,
        // HR and EZ are incompatible. Prefer HR if corrupt state enabled both.
        hardrock,
        easy: !hardrock && !!flags.easy,
        inputMode,
    };
}

function reflectPointY(point) {
    return { x: point.x, y: PLAYFIELD_HEIGHT - point.y };
}

function pointAtCurve(points, value) {
    if (!points.length) return { x: 0, y: 0, t: 0 };
    const t = Math.max(0, Math.min(1, Number(value) || 0));
    if (t <= 0 || points.length === 1) {
        const first = points[0];
        return { x: first.x, y: first.y, t };
    }
    const last = points[points.length - 1];
    if (t >= 1) return { x: last.x, y: last.y, t };

    let lo = 0;
    let hi = points.length - 1;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        const midT = Number.isFinite(points[mid].t)
            ? points[mid].t
            : mid / (points.length - 1);
        if (midT <= t) lo = mid;
        else hi = mid;
    }
    const a = points[lo];
    const b = points[hi];
    const aT = Number.isFinite(a.t) ? a.t : lo / (points.length - 1);
    const bT = Number.isFinite(b.t) ? b.t : hi / (points.length - 1);
    const span = bT - aT;
    const u = span > 1e-12 ? (t - aT) / span : 0;
    return {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        t,
    };
}

function reflectCurve(curve, hit) {
    if (!curve) return curve;

    const reflected = Object.assign(Object.create(Object.getPrototypeOf(curve)), curve);
    reflected.curve = (curve.curve || []).map(point => ({
        ...point,
        ...reflectPointY(point),
    }));
    reflected.hitObject = hit;

    if (typeof curve.pointAt === 'function') {
        if (reflected.curve.length) {
            reflected.pointAt = t => pointAtCurve(reflected.curve, t);
        } else {
            const pointAt = curve.pointAt.bind(curve);
            reflected.pointAt = t => reflectPointY(pointAt(t));
        }
    }
    return reflected;
}

// osu!stable HR reflects the playfield across its horizontal axis (X-axis in
// stable terminology): X is unchanged and Y -> 384 - Y. Stacking has already
// been applied by Track.decode(), matching lazer's post-conversion mod order.
function cloneHitForMods(source, mods) {
    const hit = Object.assign({}, source);
    if (!mods.hardrock) return hit;

    Object.assign(hit, reflectPointY(hit));
    if (hit.type === 'slider') {
        hit.keyframes = (hit.keyframes || []).map(reflectPointY);
        hit.curve = reflectCurve(hit.curve, hit);
    }
    return hit;
}
try{ window.PLAYFIELD_HEIGHT = typeof PLAYFIELD_HEIGHT !== "undefined" ? PLAYFIELD_HEIGHT : window.PLAYFIELD_HEIGHT; }catch(e){}
try{ window.resolveGameplayMods = typeof resolveGameplayMods !== "undefined" ? resolveGameplayMods : window.resolveGameplayMods; }catch(e){}
try{ window.cloneHitForMods = typeof cloneHitForMods !== "undefined" ? cloneHitForMods : window.cloneHitForMods; }catch(e){}


// ===== osu-audio.js =====
// Audio engine (ES module). Relies on browser globals: AudioContext,
// document, game (settings), mp3Parser, showErrorToast.
//import SignalsmithStretch from './lib/SignalsmithStretch.mjs';
// file:// bundle fallback (bundler comments import out)
if (typeof SignalsmithStretch === 'undefined') var SignalsmithStretch = window.SignalsmithStretch || { moduleUrl: '', create() { throw new Error('SignalsmithStretch unavailable'); } };

// Load the same ES module in the AudioWorklet realm. Besides avoiding a
// second generated copy, this keeps worklet loading compatible with sites
// whose CSP disallows executable blob: URLs.
try { SignalsmithStretch.moduleUrl = new URL('./scripts/lib/SignalsmithStretch.mjs', window.location.href).href; } catch(e) {}

const PITCH_STRETCH_TIMEOUT_MS = 10000;

function withTimeout(promise, timeoutMs, label, onLateResolve) {
  let timedOut = false;
  let timer;
  const observed = Promise.resolve(promise);
  observed.then(value => {
    if (timedOut && typeof onLateResolve === 'function') {
      try { onLateResolve(value); } catch (e) { /* ignore late cleanup failure */ }
    }
  }, () => { /* the raced path reports the original rejection */ });
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new Error(`${label} timed out after ${timeoutMs} ms`));
    }, timeoutMs);
    observed.then(value => {
      if (timedOut) return;
      clearTimeout(timer);
      resolve(value);
    }, error => {
      if (timedOut) return;
      clearTimeout(timer);
      reject(error);
    });
  });
}

function releaseStretchNode(node) {
  if (!node) return;
  try { node.disconnect(); } catch (e) {}
  try { node.port.close(); } catch (e) {}
}

function reportPitchFallback(reason) {
  console.warn("Pitch-preserving rate adjustment unavailable; falling back.", reason || "");
  if (typeof showErrorToast === 'function') {
    showErrorToast("Pitch-preserving speed is unavailable in this browser; DT/HT audio will change pitch.");
  }
}

function syncStream(node) {
    // https://stackoverflow.com/questions/10365335/decodeaudiodata-returning-a-null-error
    var buf8 = new Uint8Array(node.buf);
    buf8.indexOf = Array.prototype.indexOf;
    var i = node.sync,
      b = buf8;
    while (1) {
      node.retry++;
      i = b.indexOf(0xff, i);
      if (i == -1 || b[i + 1] & (0xe0 == 0xe0)) break;
      i++;
    }
    if (i != -1) {
      var tmp = node.buf.slice(i);
      delete node.buf;
      node.buf = null;
      node.buf = tmp;
      node.sync = i;
      return true;
    }
    return false;
  }

  function offset_predict_mp3(tags) {
    let default_offset = 22;
    if (!tags || !tags.length) {
      console.warn("mp3 offset predictor: mp3 tag missing");
      return default_offset;
    }
    let frametag = tags[tags.length - 1];
    if (frametag._section.sampleLength != 1152) {
      console.warn("mp3 offset predictor: unexpected sample length");
      return default_offset;
    }
    let vbr_tag = null;
    for (let i = 0; i < tags.length; ++i)
      if (tags[i]._section.type == "Xing") vbr_tag = tags[i];
    if (!vbr_tag) {
      return default_offset;
    }
    if (!vbr_tag.identifier) {
      console.warn("mp3 offset predictor: vbr tag identifier missing");
      return default_offset;
    }
    if (vbr_tag.vbrinfo.ENC_DELAY != 576) {
      console.warn("mp3 offset predictor: vbr ENC_DELAY value unexpected");
      return default_offset;
    }
    let sampleRate = vbr_tag.header.samplingRate;
    if (sampleRate == 32000) return 89 - 1152000 / sampleRate;
    if (sampleRate == 44100) return 68 - 1152000 / sampleRate;
    if (sampleRate == 48000) return 68 - 1152000 / sampleRate;
    console.warn("mp3 offset predictor: sampleRate unexpected");
    return default_offset;
  }

  function preprocAudio(filename, buffer) {
    let suffix = filename.substr(-3);
    if (suffix != "mp3") {
      console.log("preproc audio: ogg", suffix);
      return { startoffset: 19 };
    }
    let tags = mp3Parser.readTags(new DataView(buffer));
    if (tags.length == 3 && tags[1]._section.type == "Xing") {
      console.log("dumbifing", filename);
      let arr = new Uint8Array(buffer.byteLength - tags[1]._section.byteLength);
      arr.set(new Uint8Array(buffer, 0, tags[1]._section.offset), 0);
      let offsetAfter = tags[1]._section.offset + tags[1]._section.byteLength;
      arr.set(
        new Uint8Array(buffer, offsetAfter, buffer.byteLength - offsetAfter),
        tags[0]._section.offset
      );
      buffer = arr.buffer;
      return { startoffset: offset_predict_mp3(tags), newbuffer: arr.buffer };
    }
    return { startoffset: offset_predict_mp3(tags) };
  }

  const audioContext = new AudioContext();
  if (audioContext.state === "suspended") {
    document.body.addEventListener(
      "touchstart",
      (event) => {
        audioContext.resume();
      },
      {
        once: true,
      }
    );
  }
  // If the tab was hidden/suspended, the context clock freezes while rAF
  // stops; resume on visibility so audio and visuals re-sync without a
  // new tab.
  try {
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && audioContext.state === "suspended") {
        try { audioContext.resume(); } catch (e) {}
      }
    });
  } catch (e) { /* ignore */ }

  function OsuAudio(filename, buffer, callback) {
    var self = this;
    this.decoded = null;
    this.source = null;
    this.started = 0;
    this.position = 0;
    this.playing = false;
    this.audio = audioContext;
    this.gain = this.audio.createGain();
    this.gain.connect(this.audio.destination);
    this.playbackRate = Number(game.playbackRate) > 0 ? Number(game.playbackRate) : 1;
    this.preservePitch = game.preservePitch !== false;
    this.duration = null;
    this.stretch = null;
    this.usesTimeStretch = false;
    this.pitchPreserved = this.playbackRate === 1
      ? true
      : this.preservePitch ? null : false;
    this._stretchConnected = false;
    this._stretchStopTimer = null;
    this._sourceGeneration = 0;

    this._configureSource = function (source) {
      source.playbackRate.value = self.playbackRate;
    };
    this._prepareRatePlayback = async function () {
      if (!self.preservePitch || self.playbackRate === 1) return;
      if (!self.audio.audioWorklet || typeof AudioWorkletNode === "undefined") {
        self.pitchPreserved = false;
        reportPitchFallback("AudioWorklet is unavailable");
        return;
      }
      let stretch = null;
      try {
        const channelCount = Math.max(1, self.decoded.numberOfChannels || 1);
        stretch = await withTimeout(
          SignalsmithStretch(self.audio, {
            // Keep one input slot for the processor's inactive-path
            // contract, but explicitly select its uploaded-buffer mode so an
            // unconnected/silent input is never mistaken for live audio.
            numberOfInputs: 1,
            numberOfOutputs: 1,
            outputChannelCount: [channelCount],
            processorOptions: { internalBufferMode: true },
          }),
          PITCH_STRETCH_TIMEOUT_MS,
          "Pitch-preserving audio initialization",
          releaseStretchNode
        );
        const channels = [];
        const transfer = [];
        for (let channel = 0; channel < channelCount; ++channel) {
          const samples = self.decoded.getChannelData(channel);
          channels.push(samples);
          if (!transfer.includes(samples.buffer)) transfer.push(samples.buffer);
        }
        stretch.connect(self.gain);
        self._stretchConnected = true;
        // Transfer ownership of the decoded sample storage into the worklet.
        // Structured cloning would retain a second full-song copy in memory.
        await withTimeout(
          stretch.addBuffers(channels, transfer),
          PITCH_STRETCH_TIMEOUT_MS,
          "Pitch-preserving audio buffer upload"
        );
        self.stretch = stretch;
        self.usesTimeStretch = true;
        self.pitchPreserved = true;
        self.decoded = null;
      } catch (e) {
        releaseStretchNode(stretch);
        self.stretch = null;
        self.usesTimeStretch = false;
        self.pitchPreserved = false;
        self._stretchConnected = false;
        reportPitchFallback(e);
      }
    };
    this._startSource = function (when, offset) {
      if (self.stretch) {
        if (!self._stretchConnected) {
          self.stretch.connect(self.gain);
          self._stretchConnected = true;
        }
        self.source = self.stretch;
        // Signalsmith 1.3.2's start(duration) path can drop the active
        // segment when AudioContext time has already reached `when`. Schedule
        // an independent wall-clock stop instead; it also lets pause/seek
        // cancel the stop without corrupting the reusable node.
        self.source.start(when, offset, undefined, self.playbackRate);
        if (Number.isFinite(self.duration)) {
          const remaining = Math.max(0, self.duration - offset) / self.playbackRate;
          const delay = Math.max(0, when - self.audio.currentTime) + remaining;
          const generation = ++self._sourceGeneration;
          self._stretchStopTimer = setTimeout(() => {
            self._stretchStopTimer = null;
            if (generation !== self._sourceGeneration ||
                self.source !== self.stretch || !self.playing) return;
            self.position = self.duration;
            self.finish();
          }, delay * 1000);
          if (self._stretchStopTimer && self._stretchStopTimer.unref)
            self._stretchStopTimer.unref();
        }
        return;
      }
      self.source = self.audio.createBufferSource();
      self._configureSource(self.source);
      self.source.buffer = self.decoded;
      self.source.connect(self.gain);
      self.source.start(when, offset);
    };
    this._stopSource = function () {
      if (self._stretchStopTimer) {
        try { clearTimeout(self._stretchStopTimer); } catch (e) {}
        self._stretchStopTimer = null;
      }
      ++self._sourceGeneration;
      if (!self.source) return;
      try { self.source.onended = null; } catch (e) {}
      try { self.source.stop(); } catch (e) {}
      if (self.source !== self.stretch) {
        try { self.source.disconnect(); } catch (e) {}
      }
    };
    this.posoffset = 0;

    let t = preprocAudio(filename, buffer);
    if (t.startoffset) this.posoffset = t.startoffset;
    if (t.newbuffer) buffer = t.newbuffer;
    // Compensate for audio output latency (heard audio lags the
    // AudioContext clock). Without this, hits feel systematically early/late
    // on high-latency devices (the "every song out of sync in 2.0" reports).
    try {
      var outLat = (self.audio.outputLatency || 0) + (self.audio.baseLatency || 0);
      if (outLat > 0 && outLat < 1)
        self._outputLatencyMs = outLat * 1000 * self.playbackRate;
      else self._outputLatencyMs = 0;
    } catch (e) { self._outputLatencyMs = 0; }
    if (self._outputLatencyMs) this.posoffset += self._outputLatencyMs;
    console.log("set start offset to", this.posoffset, "ms");
    console.log("you've set global offset to", game.globalOffset || 0, "ms");
    this.posoffset += game.globalOffset || 0;

    function decode(node) {
      self.audio.decodeAudioData(
        node.buf,
        function (decoded) {
          self.decoded = decoded;
          self.duration = Number(decoded.duration);
          console.log("Song decoded");
          self._prepareRatePlayback().then(() => {
            if (typeof callback !== "undefined") callback(self);
          });
        },
        function (err) {
          console.log("Error");
          if (typeof showErrorToast === "function") {
            showErrorToast("Audio decode failed. Please report by filing an issue on Github");
          } else {
            alert(
              "Audio decode failed. Please report by filing an issue on Github"
            );
          }
          if (syncStream(node)) {
            console.log("Attempting again");
            decode(node);
          }
        }
      );
    }
    decode({ buf: buffer, sync: 0, retry: 0 });

    this.getPosition = function () {
      const p = this._getPosition() - this.posoffset / 1000;
      if (Number.isNaN(p)) {
        // The game clock must never be NaN (it freezes gameplay and prints
        // NaN:NaN timers). Log the components once for diagnosis and fall
        // back to the last good position so the game stays playable.
        if (!self._nanWarned) {
          self._nanWarned = true;
          let info = {};
          try {
            info = {
              playing: self.playing,
              position: self.position,
              currentTime: self.audio && self.audio.currentTime,
              started: self.started,
              rate: self.playbackRate,
              posoffset: self.posoffset,
            };
          } catch (e) { info.err = String(e); }
          console.error("audio clock NaN; components:", JSON.stringify(info));
          if (typeof showErrorToast === "function") {
            showErrorToast("Audio clock glitch detected (" + JSON.stringify(info) + "). If the game misbehaves, please report this.");
          }
        }
        return (typeof self._lastGoodPosition === "number") ? self._lastGoodPosition : 0;
      }
      self._lastGoodPosition = p;
      return p;
    };

    this._getPosition = function _getPosition() {
      if (!self.playing) {
        return self.position;
      } else {
        return (
          self.position +
          (self.audio.currentTime - self.started) * self.playbackRate
        );
      }
    };

    this.play = function play(wait = 0) {
      if (self.audio.state === "suspended") {
        console.warn("Audio suspended. Waiting for touchstart.");
        try { self.audio.resume(); } catch (e) { /* ignore */ }
      }
      // If resuming from a pause during lead-in (position < 0),
      // convert the negative position back into a scheduled wait so
      // audio and visuals stay in sync.
      if (!(wait > 0) && self.position < 0) {
        wait = -self.position * 1000;
      }
      // stop any leaked previous source before starting a new one
      // (prevents overlapping/echoing audio that required a new tab to fix)
      self._stopSource();
      self.source = null;
      self.playing = true;
      self.started = self.audio.currentTime;
      if (wait > 0) {
        self.position = -wait / 1000;
        self._startSource(
          self.audio.currentTime + wait / 1000 / self.playbackRate,
          0
        );
      } else {
        self._startSource(self.audio.currentTime, Math.max(0, self.position));
      }
    };

    this.stop = function stop() {
      try { self._stopSource(); } catch (e) { /* ignore */ }
      self.source = null;
      self.playing = false;
    };

    // Jump audio clock to ms (used by the Skip-intro button).
    this.skipTo = function skipTo(ms) {
      if (!self.decoded && !self.stretch) return false;
      var sec = Math.max(0, ms / 1000);
      if (Number.isFinite(self.duration) && sec >= self.duration) return false;
      var wasPlaying = self.playing;
      try { self._stopSource(); } catch (e) { /* ignore */ }
      self.source = null;
      self.position = sec;
      if (wasPlaying) {
        try {
          self.playing = true;
          self.started = self.audio.currentTime;
          self._startSource(self.audio.currentTime, sec);
        } catch (e) {
          console.error("skipTo failed", e);
          return false;
        }
      }
      return true;
    };

    this.finish = function finish() {
      this.stop();
      if (this.stretch) {
        try { this.stretch.disconnect(); } catch (e) {}
      }
      this._stretchConnected = false;
    };

    this.dispose = function dispose() {
      this.finish();
      if (this.stretch) {
        try { this.stretch.port.close(); } catch (e) {}
        this.stretch = null;
      }
      this.usesTimeStretch = false;
      this.decoded = null;
      this.duration = null;
      try { this.gain.disconnect(); } catch (e) {}
    };

    // return value true: success
    this.pause = function pause() {
      if (!self.playing) return false;
      try {
        self.position = self._getPosition();
      } catch (e) { self.position = self.position || 0; }
      try { self._stopSource(); } catch (e) { /* ignore */ }
      self.source = null;
      self.playing = false;
      return true;
    };
  }

try{ window.OsuAudio = typeof OsuAudio !== "undefined" ? OsuAudio : window.OsuAudio; }catch(e){}


// ===== overlay/break.js =====
/*
* class: BreakOverlay (extends PIXI.Container)
* 
* Construct params
*   gamefield: {width, height} in real pixels
*
*/

// Break overlay (ES module).
//import * as PIXI from '../lib/pixi.mjs';
    class BreakOverlay extends PIXI.Container {
        constructor(windowfield) {
            super();
            this.fadetime = 200;
            this.appearthreshold = 1500;
            this.visible = false;

            this.barmid = new PIXI.Sprite(Skin['bar.png']);
            this.barmid.anchor.set(0.5, 0.5);
            this.barmid.x = 0;
            this.barmid.y = 0;

            this.barleft = new PIXI.Sprite(Skin['barend.png']);
            this.barleft.anchor.set(0.1, 0.5);
            this.barleft.rotation = Math.PI;
            this.barleft.y = 0;

            this.barright = new PIXI.Sprite(Skin['barend.png']);
            this.barright.anchor.set(0.1, 0.5);
            this.barright.y = 0;

            this.barmid.blendMode = 'add';
            this.barleft.blendMode = 'add';
            this.barright.blendMode = 'add';
            this.barmid.scale.set(0.3);
            this.barleft.scale.set(0.3);
            this.barright.scale.set(0.3);

            this.addChild(this.barmid);
            this.addChild(this.barleft);
            this.addChild(this.barright);

            this.number = new PIXI.BitmapText({ text: "", style: { fontFamily: 'Venera', fontSize: 40 } });
            this.number.anchor.set(0.5);
            this.number.x = 0;
            this.number.y = -40;
            this.addChild(this.number);

            this.resize(windowfield);
        }

        resize(windowfield) {
            this.x = windowfield.width / 2;
            this.y = windowfield.height / 2;
        }

        countdown(nextapproachtime, time) {
            if (nextapproachtime - time > this.appearthreshold && !this.visible) {
                this.visible = true;
                this.starttime = time;
                this.nextapproachtime = nextapproachtime;
            }
            if (!this.visible) return;
            if (time >= this.nextapproachtime) {
                this.visible = false;
                return;
            }
            let t = this.nextapproachtime - time;
            let radius = 200 * t / (this.nextapproachtime - this.starttime);
            this.barmid.width = 2 * radius;
            this.barleft.x = -radius;
            this.barright.x = radius;
            this.number.text = Math.ceil(t / 1000).toString();
            this.alpha = Math.max(0, Math.min(1, Math.min(t, time - this.starttime - 500) / this.fadetime));
        }

        destroy(options) {
            super.destroy(options);
        }
    }

try{ window.BreakOverlay = typeof BreakOverlay !== "undefined" ? BreakOverlay : window.BreakOverlay; }catch(e){}


// ===== overlay/hiterrormeter.js =====
/*
* class: ErrorMeterOverlay (extends PIXI.Container)
* responsible for calculating & displaying combo, score, HP, accuracy...
* 
* Construct params
*   windowfield: {width, height} in real pixels
*   r300, r100, r50: hit judgement window radius (in milliseconds)
*/

// Hit-error meter overlay (ES module).
//import * as PIXI from '../lib/pixi.mjs';
    class ErrorMeter extends PIXI.Container {
        constructor(r300, r100, r50) {
            super();

            const barheight = 220;
            const color300 = 0x66ccff;
            const color100 = 0x88b300;
            const color50 = 0xffcc22;
            this.lscale = barheight / 2 / r50; // pixel per millisecond

            // Helper to create a bar piece
            const newbarpiece = (height, tint) => {
                let piece = new PIXI.Sprite(Skin["errormeterbar.png"]);
                piece.width = 2;
                piece.height = height;
                piece.tint = tint;
                piece.anchor.set(0.5);
                piece.x = 0;
                piece.y = 0;
                return piece;
            };

            this.addChild(newbarpiece(barheight, color50));
            this.addChild(newbarpiece(barheight * r100 / r50, color100));
            this.addChild(newbarpiece(barheight * r300 / r50, color300));

            let centerline = new PIXI.Sprite(Skin["errormeterbar.png"]);
            centerline.width = 5;
            centerline.height = 2;
            centerline.anchor.set(0, 0.5);
            centerline.tint = color300;
            centerline.x = 0;
            centerline.y = 0;
            this.addChild(centerline);

            this.avgmarker = new PIXI.Sprite(Skin["reversearrow.png"]);
            this.avgmarker.scale.set(0.08);
            this.avgmarker.anchor.set(0.5);
            this.avgmarker.x = -8;
            this.avgmarker.y = 0;
            this.addChild(this.avgmarker);

            this.ticks = [];
            this.poolsize = 20;
            for (let i = 0; i < this.poolsize; ++i) {
                let tick = new PIXI.Sprite(Skin["errormeterindicator.png"]);
                tick.scale.set(0.2);
                tick.anchor.set(0, 0.5);
                tick.alpha = 0;
                tick.t0 = -23333;
                tick.x = 2;
                this.ticks.push(tick);
                this.addChild(tick);
            }
            this.poolptr = 0;
            this.avgerror = 0;
        }

        update(time) {
            for (let i = 0; i < this.poolsize; ++i) {
                this.ticks[i].alpha = Math.exp(-(time - this.ticks[i].t0) / 1000);
            }
        }

        hit(hiterror, time) {
            let tick = this.ticks[this.poolptr];
            this.poolptr = (this.poolptr + 1) % this.poolsize;
            tick.t0 = time;
            tick.y = hiterror * this.lscale;
            this.avgerror = this.avgerror * 0.9 + hiterror * 0.1;
            this.avgmarker.y = this.avgerror * this.lscale;
        }
    }

    class ErrorMeterOverlay extends PIXI.Container {
        constructor(windowfield, r300, r100, r50) {
            super();
            this.barl = new ErrorMeter(r300, r100, r50);
            this.barr = new ErrorMeter(r300, r100, r50);
            this.record = [];
            this.barr.scale.x = -1;
            this.addChild(this.barl);
            this.addChild(this.barr);
            this.resize(windowfield);
        }

        resize(windowfield) {
            this.barl.x = 27;
            this.barl.y = windowfield.height / 2;
            this.barr.x = windowfield.width - 27;
            this.barr.y = windowfield.height / 2;
        }

        hit(hiterror, time) {
            this.barl.hit(hiterror, time);
            this.barr.hit(hiterror, time);
            this.record.push(hiterror);
        }

        update(time) {
            this.barl.update(time);
            this.barr.update(time);
        }

        destroy(options) {
            super.destroy(options);
        }
    }

try{ window.ErrorMeterOverlay = typeof ErrorMeterOverlay !== "undefined" ? ErrorMeterOverlay : window.ErrorMeterOverlay; }catch(e){}


// ===== overlay/loading.js =====
// Loading overlay (ES module). Skin is a global.
//import * as PIXI from '../lib/pixi.mjs';
class LoadingMenu extends PIXI.Container {
        constructor(windowfield, track) {
            super();
            this.fadetime = 200;
            this.alpha = 1;
            this.hidden = false;

            // Background setup
            this.bg = new PIXI.Sprite(Skin['hpbarright.png']);
            this.bg.rotation = Math.PI / 2;
            this.bg.anchor.set(0.5);
            this.bg.scale.set(0.6, 500);
            this.bg.alpha = 0.8;
            this.addChild(this.bg);

            this.titletext = new PIXI.BitmapText({
                text: track.metadata.Title || '-',
                style: { fontFamily: 'Venera', fontSize: 24 }
            });
            this.artisttext = new PIXI.BitmapText({
                text: track.metadata.Artist || '-',
                style: { fontFamily: 'Venera', fontSize: 14 }
            });
            this.versiontext = new PIXI.BitmapText({
                text: track.metadata.Version || '-',
                style: { fontFamily: 'Venera', fontSize: 14 }
            });
            this.sourcetext = new PIXI.BitmapText({
                text: `Source: ${track.metadata.Source || '-'}`,
                style: { fontFamily: 'Venera', fontSize: 14 }
            });
            this.mappertext = new PIXI.BitmapText({
                text: `Mapper: ${track.metadata.Creator || '-'}`,
                style: { fontFamily: 'Venera', fontSize: 14 }
            });

            // Configure text anchors
            [this.titletext, this.artisttext, this.versiontext, this.sourcetext, this.mappertext].forEach(text => {
                text.anchor.set(0.5);
                this.addChild(text);
            });

            // Loading spinner
            this.loading = new PIXI.Sprite(Skin['dot.png']);
            this.loading.anchor.set(0.5, 0.3);
            this.loading.scale.set(1, 0.6);
            this.addChild(this.loading);

            this.resize(windowfield);
        }

        resize(windowfield) {
            this.bg.x = windowfield.width / 2;
            this.bg.y = windowfield.height / 2;

            this.titletext.y = windowfield.height / 2 - 90;
            this.artisttext.y = windowfield.height / 2 - 60;
            this.versiontext.y = windowfield.height / 2 + 60;
            this.sourcetext.y = windowfield.height / 2 + 85;
            this.mappertext.y = windowfield.height / 2 + 110;

            this.loading.position.set(windowfield.width / 2, windowfield.height / 2);

            // Horizontal positions set once since they're all centered
            const centerX = windowfield.width / 2;
            this.titletext.x = centerX;
            this.artisttext.x = centerX;
            this.versiontext.x = centerX;
            this.sourcetext.x = centerX;
            this.mappertext.x = centerX;
        }

        hide() {
            this.hidden = true;
        }

        updateloading(timestamp) {
            this.loading.rotation = timestamp / 128;
        }

        update(timestamp) {
            if (!this.visible) return;

            if (!this.hidden) {
                this.updateloading(timestamp);
                return;
            }

            if (!this.t0) {
                this.t0 = timestamp;
                this.changed = false;
            }

            const dt = timestamp - this.t0;
            this.alpha = dt > this.fadetime ? 0 : 1 - dt / this.fadetime;
            this.visible = dt <= this.fadetime;
        }

        destroy(options) {
            super.destroy(options);
            // Explicitly remove references
            this.bg = null;
            this.loading = null;
            // Add similar cleanup for other elements if needed
        }
    }
try{ window.LoadingMenu = typeof LoadingMenu !== "undefined" ? LoadingMenu : window.LoadingMenu; }catch(e){}


// ===== overlay/progress.js =====
/*
* class: ProgressOverlay (extends PIXI.Container)
* 
* Construct params
*   gamefield: {width, height} in real pixels
*
*/

// Progress overlay (ES module).
//import * as PIXI from '../lib/pixi.mjs';
    class ProgressOverlay extends PIXI.Container {
        constructor(windowfield, starttime, endtime) {
            super();
            this.starttime = starttime;
            this.endtime = endtime;

            // remaining time, in lower right corner
            this.remaining = new PIXI.BitmapText({ text: "", style: { fontFamily: 'Venera', fontSize: 16 } });
            this.remaining.tint = 0xddffff;
            this.remaining.anchor.set(1);
            this.addChild(this.remaining);
            this.past = new PIXI.BitmapText({ text: "", style: { fontFamily: 'Venera', fontSize: 16 } });
            this.past.tint = 0xddffff;
            this.past.anchor.set(0, 1);
            this.addChild(this.past);

            this.resize(windowfield);
        }

        resize(windowfield) {
            this.remaining.x = windowfield.width - 10;
            this.remaining.y = windowfield.height - 10;
            this.past.x = 10;
            this.past.y = windowfield.height - 10;
        }

        static timeformat(seconds) {
            let s = Math.round(seconds);
            let prefix = '';
            if (s < 0) {
                prefix = '-';
                s = -s;
            }
            return prefix + Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
        }

        update(time) {
            if (Number.isNaN(time)) return; // clock glitch: keep last text
            this.remaining.text = ProgressOverlay.timeformat(Math.max(0, (this.endtime - time) / 1000));
            this.past.text = ProgressOverlay.timeformat((time - this.starttime) / 1000);
        }

        destroy(options) {
            super.destroy(options);
        }
    }

try{ window.ProgressOverlay = typeof ProgressOverlay !== "undefined" ? ProgressOverlay : window.ProgressOverlay; }catch(e){}


// ===== overlay/score.js =====
/*
* class: ScoreOverlay (extends PIXI.Container)
* responsible for calculating & displaying combo, score, HP, accuracy...
* 
* Construct params
*   gamefield: {width, height} in real pixels
*
* properties
*   tint: 24-bit integer color of display
*   
*/

 // Score overlay (ES module). localforage is a global.
//import * as PIXI from '../lib/pixi.mjs';
    function addPlayHistory(summary) {
        if (!window.playHistory1000) {
            window.playHistory1000 = [];
        }
        window.playHistory1000.push(summary);
        if (window.playHistory1000.length > 1000)
            window.playHistory1000.shift();
        // save history
        if (window.localforage) {
            localforage.setItem("playhistory1000", window.playHistory1000, function (err, val) {
                if (err) {
                    console.error("Error saving play history");
                }
            });
        }
    }

    function grade(acc) {
        if (acc >= 1) return 'SS';
        if (acc >= 0.95) return 'S';
        if (acc >= 0.9) return 'A';
        if (acc >= 0.8) return 'B';
        if (acc >= 0.7) return 'C';
        return 'D';
    }

    class LazyNumber {
        constructor(value = 0) {
            this.value = value;
            this.target = value;
            this.lasttime = -1000000; // playback can start before time=0
        }
        static get lag() { return 200; }
        update(time) {
            this.value += (this.target - this.value) * (1 - Math.exp((this.lasttime - time) / LazyNumber.lag));
            this.lasttime = time;
        }
        set(time, value) {
            this.update(time);
            this.target = value;
        }
        valueAt(time) {
            this.update(time);
            return this.value;
        }
    }

    class ScoreOverlay extends PIXI.Container {
        constructor(windowfield, HPdrain, scoreMultiplier) {
            super();
            this.field = windowfield;
            this.HPdrain = HPdrain;
            this.scaleMul = windowfield.height / 800;
            this.scoreMultiplier = scoreMultiplier;

            this.score = 0; // already multiplied by scoreMultiplier
            this.combo = 0;
            this.maxcombo = 0;
            this.judgeTotal = 0;
            this.maxJudgeTotal = 0;
            this.HP = 1;
            this.fullcombo = true;
            // accuracy = judgeTotal / maxJudgeTotal
            this.onfail = null;
            this.judgecnt = {
                great: 0,
                good: 0,
                meh: 0,
                miss: 0,
            };

            this.score4display = new LazyNumber(this.score);
            this.combo4display = new LazyNumber(this.combo);
            this.accuracy4display = new LazyNumber(1);
            this.HP4display = new LazyNumber(this.HP);

            // Utility to create sprite arrays
            this.scoreDigits = this.newSpriteArray(10, 0.4, 0xddffff); // 9999999999
            this.comboDigits = this.newSpriteArray(6, 0.2, 0xddffff);   // 99999x
            this.accuracyDigits = this.newSpriteArray(7, 0.2, 0xddffff); // 100.00%
            this.charspacing = 10; // in texture pixels (missing this NaNs every digit position)
            this.HPbar = this.newSpriteArray(3, 0.5);
            this.HPbar[0].texture = Skin["hpbarleft.png"];
            this.HPbar[1].texture = Skin["hpbarright.png"];
            this.HPbar[2].texture = Skin["hpbarmid.png"];
            this.HPbar[0].anchor.x = 1;
            this.HPbar[0].scale.x = this.field.width / 500;
            this.HPbar[1].scale.x = this.field.width / 500;
            this.HPbar[0].y = -7 * this.scaleMul;
            this.HPbar[1].y = -7 * this.scaleMul;
            this.HPbar[2].y = -7 * this.scaleMul;
        }

        newSpriteArray(len, scaleMul = 1, tint = 0xffffff) {
            let a = new Array(len);
            for (let i = 0; i < len; ++i) {
                a[i] = new PIXI.Sprite();
                a[i].scale.x = a[i].scale.y = this.scaleMul * scaleMul;
                a[i].anchor.set(0, 0);
                a[i].alpha = 1;
                a[i].tint = tint;
                this.addChild(a[i]);
            }
            return a;
        }

        resize(windowfield) {
            this.field = windowfield;
            this.scaleMul = windowfield.height / 800;
            const f = (arr, mul) => {
                arr.forEach(sprite => { sprite.scale.x = sprite.scale.y = mul; });
            };
            f(this.scoreDigits, this.scaleMul * 0.4);
            f(this.comboDigits, this.scaleMul * 0.2);
            f(this.accuracyDigits, this.scaleMul * 0.2);
            f(this.HPbar, this.scaleMul * 0.5);
            this.HPbar[0].scale.x = this.field.width / 500;
            this.HPbar[1].scale.x = this.field.width / 500;
            this.HPbar[0].y = -7 * this.scaleMul;
            this.HPbar[1].y = -7 * this.scaleMul;
            this.HPbar[2].y = -7 * this.scaleMul;
        }

        HPincreasefor(result) {
            switch (result) {
                case 0:
                    return -0.02 * this.HPdrain;
                case 50:
                    return 0.01 * (4 - this.HPdrain);
                case 100:
                    return 0.01 * (8 - this.HPdrain);
                case 300:
                    return 0.01 * (10.2 - this.HPdrain);
                default:
                    return 0;
            }
        }

        hit(result, maxresult, time) {
            if (maxresult === 300) {
                if (result === 300) this.judgecnt.great++;
                if (result === 100) this.judgecnt.good++;
                if (result === 50) this.judgecnt.meh++;
                if (result === 0) this.judgecnt.miss++;
            }
            this.judgeTotal += result;
            this.maxJudgeTotal += maxresult;
            this.score += this.scoreMultiplier * result * (1 + this.combo / 25);
            let oldCombo = this.combo;
            this.combo = (result > 0) ? this.combo + 1 : 0;
            if (result === 0) {
                this.fullcombo = false;
                if (oldCombo > 20) {
                    window.game.sampleComboBreak.volume = window.game.masterVolume * window.game.effectVolume;
                    window.game.sampleComboBreak.playbackRate = window.game.playbackRate || 1;
                    window.game.sampleComboBreak.play();
                }
            }
            this.maxcombo = Math.max(this.maxcombo, this.combo);
            if (this.HP >= 0) this.HP += this.HPincreasefor(result);
            this.HP = Math.min(1, this.HP);

            this.score4display.set(time, this.score);
            this.combo4display.set(time, this.combo);
            this.accuracy4display.set(time, this.judgeTotal / this.maxJudgeTotal);
            this.HP4display.set(time, Math.max(0, this.HP));
        }

        setSpriteArrayText(arr, str) {
            let width = 0;
            if (str.length > arr.length)
                console.error("displaying string failed");
            for (let i = 0; i < str.length; ++i) {
                let ch = str[i] === "%" ? "percent" : str[i];
                let textname = "score-" + ch + ".png";
                arr[i].texture = Skin[textname];
                arr[i].knownwidth = arr[i].scale.x * (Skin[textname].width + this.charspacing);
                arr[i].visible = true;
                width += arr[i].knownwidth;
            }
            for (let i = str.length; i < arr.length; ++i) {
                arr[i].visible = false;
            }
            arr.width = width;
            arr.useLength = str.length;
        }

        setSpriteArrayPos(arr, x, y) {
            let curx = x;
            if (arr.useLength > 0) {
                for (let i = 0; i < arr.useLength; ++i) {
                    arr[i].x = curx + arr[i].scale.x * this.charspacing / 2;
                    arr[i].y = y;
                    curx += arr[i].knownwidth;
                }
            } else {
                throw "wtf!";
            }
        }

        update(time) {
            if (Number.isNaN(time)) {
                console.error("score overlay update with time = NaN");
                return;
            }
            let HPpos = this.HP4display.valueAt(time) * this.field.width;
            this.HPbar[0].x = HPpos;
            this.HPbar[1].x = HPpos;
            this.HPbar[2].x = HPpos;
            this.setSpriteArrayText(this.scoreDigits, Math.round(this.score4display.valueAt(time)).toString().padStart(6, '0'));
            this.setSpriteArrayText(this.comboDigits, Math.round(this.combo4display.valueAt(time)).toString() + "x");
            this.setSpriteArrayText(this.accuracyDigits, (this.accuracy4display.valueAt(time) * 100).toFixed(2) + "%");

            let basex = this.field.width * 0.5;
            let basey = this.field.height * 0.017;
            let unit = Math.min(this.field.width / 640, this.field.height / 480);
            this.setSpriteArrayPos(this.scoreDigits, basex - this.scoreDigits.width / 2, basey);
            this.setSpriteArrayPos(this.accuracyDigits, basex - this.scoreDigits.width / 2 - this.accuracyDigits.width - 16 * unit, basey + 3 * unit);
            this.setSpriteArrayPos(this.comboDigits, basex + this.scoreDigits.width / 2 + 16 * unit, basey + 3 * unit);
        }

        showSummary(metadata, hiterrors, retryCallback, quitCallback) {
            // Note: For clarity, this method code has been kept similar to your original.
            function errortext(a) {
                let sum = 0;
                for (let i = 0; i < a.length; ++i)
                    sum += a[i];
                let avg = sum / a.length;
                let sumsqerr = 0;
                for (let i = 0; i < a.length; ++i)
                    sumsqerr += (a[i] - avg) ** 2;
                let stdev = Math.sqrt(sumsqerr / a.length);
                let sgnavg = avg.toFixed(0);
                if (sgnavg[0] !== '-')
                    sgnavg = '+' + sgnavg;
                return sgnavg + "±" + stdev.toFixed(0) + "ms";
            }
            function modstext(game) {
                let l = [];
                if (game.easy) l.push("EZ");
                if (game.daycore) l.push("DC");
                if (game.halftime) l.push("HT");
                if (game.hidden) l.push("HD");
                if (game.hardrock) l.push("HR");
                if (game.doubletime) l.push("DT");
                if (game.nightcore) l.push("NC");
                if (game.relax) l.push("RL");
                if (game.autopilot) l.push("AP");
                if (game.autoplay) l.push("AT");
                return l.length === 0 ? "" : l.join('+');
            }
            function newdiv(parent, classname, text) {
                let div = document.createElement("div");
                if (parent) parent.appendChild(div);
                if (classname) div.className = classname;
                if (text) div.innerText = text;
                return div;
            }
            let acc = this.judgeTotal / this.maxJudgeTotal;
            let rank = this.HP < 0 ? "F" : (acc >= 1 ? 'SS'
                : acc >= 0.95 ? 'S'
                : acc >= 0.9 ? 'A'
                : acc >= 0.8 ? 'B'
                : acc >= 0.7 ? 'C' : 'D');
            let grading = newdiv(null, "grading");
            grading.classList.add("transparent");
            document.body.appendChild(grading);
            let top = newdiv(grading, "top");
            let info = newdiv(top, "beatmap-info");
            newdiv(info, "title", metadata.Title);
            newdiv(info, "artist", metadata.Artist);
            newdiv(info, "version", metadata.Version);
            newdiv(info, "mapper", "mapped by " + metadata.Creator);
            newdiv(info, "version", modstext(window.game));
            newdiv(top, "ranking", "Ranking");
            newdiv(top, "grade " + rank, rank);
            let left = newdiv(grading, "left");
            newdiv(left, "block score", Math.round(this.score).toString());
            newdiv(left, "block acc", (acc * 100).toFixed(2) + "%");
            newdiv(left, "block err", errortext(hiterrors));
            newdiv(left, "block great", this.judgecnt.great.toString());
            newdiv(left, "block good", this.judgecnt.good.toString());
            newdiv(left, "block meh", this.judgecnt.meh.toString());
            newdiv(left, "block miss", this.judgecnt.miss.toString());
            newdiv(left, "block placeholder");
            newdiv(left, "block combo", this.maxcombo.toString() + "x");
            if (this.fullcombo)
                newdiv(left, "fullcombo");
            let b1 = newdiv(grading, "btn retry");
            newdiv(b1, "inner", "Retry");
            b1.onclick = () => {
                grading.remove();
                retryCallback();
            }
            let b2 = newdiv(grading, "btn quit");
            newdiv(b2, "inner", "Quit");
            b2.onclick = () => {
                grading.remove();
                quitCallback();
            }
            window.setTimeout(() => { grading.classList.remove("transparent"); }, 100);

            // Generate summary data
            let summary = {
                sid: metadata.BeatmapSetID,
                bid: metadata.BeatmapID,
                title: metadata.Title,
                version: metadata.Version,
                mods: modstext(window.game),
                grade: rank,
                score: Math.round(this.score).toString(),
                combo: this.maxcombo.toString(),
                acc: (acc * 100).toFixed(2) + "%",
                time: new Date().getTime()
            }
            // Add play history...
            if (!window.playHistory1000) window.playHistory1000 = [];
            window.playHistory1000.push(summary);
            if (window.playHistory1000.length > 1000)
                window.playHistory1000.shift();
            if (window.localforage) {
                window.localforage.setItem("playhistory1000", window.playHistory1000, function (err, val) {
                    if (err) console.error("Error saving play history");
                });
            }
        }

        // Optionally override destroy if you need to clean up custom properties
        destroy(options) {
            super.destroy(options);
        }
    }

try{ window.ScoreOverlay = typeof ScoreOverlay !== "undefined" ? ScoreOverlay : window.ScoreOverlay; }catch(e){}


// ===== overlay/volume.js =====
/*
* class: VolumeMenu (extends PIXI.Container)
* 
* Construct params
*   gamefield: {width, height} in real pixels
*
*/

// Volume overlay (ES module).
//import * as PIXI from '../lib/pixi.mjs';
    class VolumeMenu extends PIXI.Container {
        constructor(windowfield) {
            super();
            this.fadetime = 1000;
            this.visible = false;
            this.alpha = 1;
            this.t0 = 0;

            this.mastertext = new PIXI.BitmapText({ text: 'MASTER', style: { fontFamily: 'Venera', fontSize: 24 } });
            this.mastertext.anchor.set(0.5);
            this.volumetext = new PIXI.BitmapText({ text: '', style: { fontFamily: 'Venera', fontSize: 40 } });
            this.volumetext.anchor.set(0.5);
            this.addChild(this.mastertext);
            this.addChild(this.volumetext);
            
            this.resize(windowfield);
        }

        resize(windowfield) {
            this.mastertext.x = windowfield.width - 100;
            this.mastertext.y = windowfield.height / 2 - 30;
            this.volumetext.x = windowfield.width - 100;
            this.volumetext.y = windowfield.height / 2 + 10;
        }

        setVolume(volume) {
            this.changed = true;
            this.volumetext.text = Math.round(volume).toString();
        }

        update(timestamp) {
            if (this.changed) {
                this.visible = true;
                this.t0 = timestamp;
                this.changed = false;
            }
            if (!this.visible)
                return;
            let dt = timestamp - this.t0;
            if (dt > this.fadetime) {
                this.visible = false;
            } else {
                this.alpha = 1 - Math.pow(dt / this.fadetime, 5);
            }
        }

        destroy(options) {
            super.destroy(options);
        }
    }

try{ window.VolumeMenu = typeof VolumeMenu !== "undefined" ? VolumeMenu : window.VolumeMenu; }catch(e){}


// ===== sliderBall.js =====
// Procedural osu!-style slider ball + cursor trail textures.
//
// The atlas sliderb.png center is ~12% opaque black: the clipped body
// edge shows straight through the "thumb", reading as the slider being
// cut off underneath it. Stable's ball is an opaque white core with
// pronounced top-light shading (bright crown fading to a dim base), a
// soft specular sheen upper-left, a defined gray rim and a feathered
// edge, sized to the track width. Shading stays grayscale (stable's
// ball is untinted white); tests pin the core near-white.
//
// Pure functions (no PIXI import) so tests can assert the profiles
// headlessly. Buffers are premultiplied RGBA: declare alphaMode
// 'premultiplied-alpha' on upload, or v8 double-premultiplies and the
// sprite renders dark (same lesson as the slider gradient texture).
const BALL_SIZE = 256;
const CENTER = (BALL_SIZE - 1) / 2; // 127.5: pixel-center symmetric

function makeSliderBallData() {
    const S = BALL_SIZE;
    const buff = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; ++y) {
        for (let x = 0; x < S; ++x) {
            const d = Math.hypot(x - CENTER, y - CENTER);
            let rgb, alpha;
            if (d <= 96) {
                // opaque core: radial falloff (255 -> 237), pronounced
                // top-light gradient (crown +20, base -20, fading out at
                // the rim so it meets the gray rim exactly), plus a soft
                // specular sheen upper-left
                const u = d / 96;
                const dir = ((CENTER - y) / 96) * (1 - u * u) * 20;
                const hx = x - (CENTER - 30), hy = y - (CENTER - 38);
                const hd = Math.hypot(hx, hy) / 55;
                const sheen = hd >= 1 ? 0 : 8 * (1 - hd * hd) * (1 - hd * hd);
                rgb = Math.round(Math.min(255, Math.max(0, 255 - 18 * u * u + dir + sheen)));
                alpha = 255;
            } else if (d <= 108) {
                // defined gray rim (237 -> 140), still opaque
                const u = (d - 96) / 12;
                rgb = Math.round(237 - 97 * u);
                alpha = 255;
            } else if (d < 126) {
                // soft feathered edge to transparent
                const u = (d - 108) / 18;
                rgb = 140;
                alpha = Math.round(255 * (1 - u));
            } else {
                rgb = 0;
                alpha = 0;
            }
            // premultiply (white/gray source: rgb >= alpha blend base)
            const o = (y * S + x) * 4;
            buff[o] = Math.round(rgb * alpha / 255);
            buff[o + 1] = Math.round(rgb * alpha / 255);
            buff[o + 2] = Math.round(rgb * alpha / 255);
            buff[o + 3] = alpha;
        }
    }
    return { data: buff, width: S, height: S };
}

// Soft round dot for the cursor trail (stable fades small dots behind
// the cursor). Alpha falls off smoothly; same premultiplied contract.
const TRAIL_SIZE = 64;
function makeTrailData() {
    const S = TRAIL_SIZE;
    const buff = new Uint8Array(S * S * 4);
    const c = (S - 1) / 2;
    for (let y = 0; y < S; ++y) {
        for (let x = 0; x < S; ++x) {
            const d = Math.hypot(x - c, y - c) / c; // 0 center .. ~1.42 corner
            // solid-ish core fading to transparent at the rim
            const a = d >= 1 ? 0 : Math.round(255 * Math.pow(1 - d * d, 1.5));
            const o = (y * S + x) * 4;
            buff[o] = a;
            buff[o + 1] = a;
            buff[o + 2] = a;
            buff[o + 3] = a;
        }
    }
    return { data: buff, width: S, height: S };
}
try{ window.BALL_SIZE = typeof BALL_SIZE !== "undefined" ? BALL_SIZE : window.BALL_SIZE; }catch(e){}
try{ window.makeSliderBallData = typeof makeSliderBallData !== "undefined" ? makeSliderBallData : window.makeSliderBallData; }catch(e){}
try{ window.TRAIL_SIZE = typeof TRAIL_SIZE !== "undefined" ? TRAIL_SIZE : window.TRAIL_SIZE; }catch(e){}
try{ window.makeTrailData = typeof makeTrailData !== "undefined" ? makeTrailData : window.makeTrailData; }catch(e){}


// ===== SliderMesh.js =====
/*
 * custom class, extends PIXI.Container
 * Renders an osu! slider with lazer's two-pass path pipeline:
 *
 *  1. coverage prepass: one quad per path segment (extended by the body
 *     radius at both ends so round caps/joins emerge from the field),
 *     drawn with blend equation MAX (ONE/ONE) into a per-slider
 *     RenderTexture. Each fragment writes
 *         clamp(1 - dstToLine(segA, segB, fragPos) / radius, 0, 1)
 *     so the MAX over overlapping quads is the fragment closest to the
 *     path: an exact union of capsules. Overlapping legs, kinks and
 *     folds resolve on the GPU; no CPU boolean geometry, no miter/trim
 *     bookkeeping, no double-drawn borders crossing a fold's interior.
 *
 *  2. composite: one static quad over the path bounds samples the
 *     coverage texture and maps (1 - coverage) through the gradient LUT
 *     (border / inner fill / rim blur), scaled by the slider's global
 *     alpha. The LUT is not monotone (interior alpha dips toward the
 *     center), so colors must be composed AFTER the max, never blended
 *     with it.
 *
 * Snaking rebuilds the prepass quads from the partial path and only
 * re-renders the coverage texture when the geometry (or its pixel size)
 * changes. The playfield transform lives entirely in the composite
 * vertex shader, so window resizes affect only the texture size.
 * Per-frame work for a complete slider is uniform updates only.
 *
 * constructor params
 *   curve: { curve: [{x,y,t}], pointAt(t) }, in osu pixels
 *   radius: radius of hit circle, in osu! pixels
 *   tintid: color slot index
 */

//import * as PIXI from './lib/pixi.mjs';

// GLSL ES 1.00 (no #version: v8 rewrites `in`/`out`/`texture`/`finalColor`
// through WebGL1 compatibility defines). Fragment sources must start with
// `precision highp` or v8 prepends its default mediump: the distance field
// would otherwise quantize visibly on high-DPI screens.

// Pass 1 vertex: bounds -> NDC so the quad fills the coverage texture.
// gl_Position.w = 1, so the path/segment varyings interpolate exactly.
const prepassVertexSrc = `
in vec2 position;
in vec2 segA;
in vec2 segB;
out vec2 vPath;
out vec2 vSegA;
out vec2 vSegB;
uniform float scaleX;
uniform float scaleY;
uniform float offX;
uniform float offY;
void main() {
    vPath = position;
    vSegA = segA;
    vSegB = segB;
    gl_Position = vec4(position.x * scaleX + offX, position.y * scaleY + offY, 0.0, 1.0);
}`;

// Pass 1 fragment: coverage of this segment's capsule (verbatim port of
// osu-framework sh_PathPrepass's dstToLine + falloff). MAX blending
// across overlapping fragments picks the smallest distance-to-path.
const prepassFragmentSrc = `precision highp float;
in vec2 vPath;
in vec2 vSegA;
in vec2 vSegB;
uniform float radius;
out vec4 finalColor;

float dstToLine(vec2 p, vec2 a, vec2 b) {
    vec2 dir = b - a;
    float len2 = dot(dir, dir);
    if (len2 < 1e-6) return distance(p, a);
    float t = clamp(dot(p - a, dir), 0.0, len2) / len2;
    return distance(p, a + dir * t);
}

void main() {
    float cov = clamp(1.0 - dstToLine(vPath, vSegA, vSegB) / radius, 0.0, 1.0);
    if (cov <= 0.0) discard;
    finalColor = vec4(cov, cov, cov, cov);
}`;

// Pass 2 vertex: the usual playfield transform of the bounds quad.
const vertexSrc = `
in vec2 position;
in vec2 aUv;
out vec2 vUv;
uniform float dx;
uniform float dy;
uniform float ox;
uniform float oy;
void main() {
    vUv = aUv;
    gl_Position = vec4(position.x * dx + ox, position.y * dy + oy, 0.0, 1.0);
}`;

// Pass 2 fragment: coverage -> gradient LUT. The cutout at cov == 0
// keeps the body from touching fragments outside the path (lazer's
// `dstFromEdge > 0` cutout); the LUT already fades to alpha 0 at the
// rim, so the edge stays seamless.
const fragmentSrc = `precision highp float;
in vec2 vUv;
uniform sampler2D uCoverage;
uniform sampler2D uSampler2;
uniform float alpha;
uniform float texturepos;
out vec4 finalColor;
void main() {
    float cov = texture(uCoverage, vUv).r;
    if (cov <= 0.0) discard;
    finalColor = alpha * texture(uSampler2, vec2(1.0 - cov, texturepos));
}`;

function makeCompositeUniforms() {
    return new PIXI.UniformGroup({
        alpha: { value: 1, type: 'f32' },
        texturepos: { value: 0, type: 'f32' },
        dx: { value: 1, type: 'f32' },
        dy: { value: -1, type: 'f32' },
        ox: { value: 0, type: 'f32' },
        oy: { value: 0, type: 'f32' },
    });
}

// Prepass projection (bounds -> NDC) depends only on the static path
// bounds, never on the playfield transform, so these are set once.
function makePrepassUniforms(b, radius) {
    // degenerate bounds (radius 0) would otherwise divide by zero
    const sx = b.x1 > b.x0 ? 2 / (b.x1 - b.x0) : 0;
    const sy = b.y1 > b.y0 ? 2 / (b.y1 - b.y0) : 0;
    return new PIXI.UniformGroup({
        scaleX: { value: sx, type: 'f32' },
        scaleY: { value: sy, type: 'f32' },
        offX: { value: -1 - b.x0 * sx, type: 'f32' },
        offY: { value: -1 - b.y0 * sy, type: 'f32' },
        radius: { value: radius, type: 'f32' },
    });
}

// osu!-style snaking: the visible prepass geometry is rebuilt from the
// truncated point list (partial path) instead of clipping the full body
// in the shader, so the moving head is a true round cap of the same
// distance field — seamless by construction, like lazer's SliderBody.
function partialPoints(pts, fromT, toT) {
    // pts sorted by .t (curve grid); keeps [fromT, toT] with exact
    // interpolated boundary points so caps land precisely on the head.
    const out = [];
    const n = pts.length;
    if (!n) return out;
    const at = (t) => {
        if (t <= pts[0].t) return { x: pts[0].x, y: pts[0].y, t };
        const last = pts[n - 1];
        if (t >= last.t) return { x: last.x, y: last.y, t };
        let lo = 0, hi = n - 1;
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (pts[mid].t <= t) lo = mid; else hi = mid;
        }
        const a = pts[lo], b = pts[hi];
        const span = b.t - a.t;
        const u = span > 1e-12 ? (t - a.t) / span : 0;
        return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, t };
    };
    if (fromT > pts[0].t + 1e-12) out.push(at(fromT));
    for (let i = 0; i < n; ++i)
        if (pts[i].t >= fromT && pts[i].t <= toT) out.push(pts[i]);
    if (toT < pts[n - 1].t - 1e-12) out.push(at(toT));
    // An on-grid cut duplicates that grid point (kept + interpolated);
    // drop exact consecutive duplicates (same-position folds with
    // different t are kept: only all-equal triples merge).
    return out.filter((p, i) => i === 0 ||
        Math.abs(p.x - out[i - 1].x) > 1e-9 ||
        Math.abs(p.y - out[i - 1].y) > 1e-9 ||
        Math.abs(p.t - out[i - 1].t) > 1e-12);
}

function newTextureData(colors, SliderTrackOverride, SliderBorder) {
    const borderwidth = 0.128;
    const innerPortion = 1 - borderwidth;
    const edgeOpacity = 0.8;
    const centerOpacity = 0.3;
    const blurrate = 0.015;
    const width = 200;
    let buff = new Uint8Array(colors.length * width * 4);

    for (let k = 0; k < colors.length; ++k) {
        let tint = (typeof (SliderTrackOverride) != 'undefined') ? SliderTrackOverride : colors[k];
        let bordertint = (typeof (SliderBorder) != 'undefined') ? SliderBorder : 0xffffff;
        let borderR = (bordertint >> 16) / 255;
        let borderG = ((bordertint >> 8) & 255) / 255;
        let borderB = (bordertint & 255) / 255;
        let borderA = 1.0;
        let innerR = (tint >> 16) / 255;
        let innerG = ((tint >> 8) & 255) / 255;
        let innerB = (tint & 255) / 255;
        let innerA = 1.0;
        for (let i = 0; i < width; i++) {
            let position = i / width;
            let R, G, B, A;
            if (position >= innerPortion) {
                R = borderR;
                G = borderG;
                B = borderB;
                A = borderA;
            } else {
                R = innerR;
                G = innerG;
                B = innerB;
                A = innerA * ((edgeOpacity - centerOpacity) * position / innerPortion + centerOpacity);
            }
            R *= A;
            G *= A;
            B *= A;
            if (1 - position < blurrate) {
                R *= (1 - position) / blurrate;
                G *= (1 - position) / blurrate;
                B *= (1 - position) / blurrate;
                A *= (1 - position) / blurrate;
            }
            if (innerPortion - position > 0 && innerPortion - position < blurrate) {
                let mu = (innerPortion - position) / blurrate;
                R = mu * R + (1 - mu) * borderR * borderA;
                G = mu * G + (1 - mu) * borderG * borderA;
                B = mu * B + (1 - mu) * borderB * borderA;
                A = mu * innerA + (1 - mu) * borderA;
            }
            buff[(k * width + i) * 4] = R * 255;
            buff[(k * width + i) * 4 + 1] = G * 255;
            buff[(k * width + i) * 4 + 2] = B * 255;
            buff[(k * width + i) * 4 + 3] = A * 255;
        }
    }
    return { data: buff, width: width, height: colors.length };
}

// Plain { pos, segA, segB, index, quads } (no GL objects): one quad per
// segment, extended by radius at both ends. The rectangle of segment AB
// extended by +/-radius along its direction contains the whole capsule
// (round caps included: |component| of any corner offset is at least
// radius per axis), so the union of the quads covers every point within
// radius of the path — the GPU max of the per-fragment distance field
// over them is the exact slider shape. Consecutive near-coincident
// points are dropped (their neighbors' quads cover the joint disc), and
// a fully degenerate curve falls back to a tiny segment so we never
// emit an empty mesh or NaN normals.
function capsuleQuads(pts0, radius) {
    let pts = [];
    for (let i = 0; i < pts0.length; ++i)
        if (i === 0 || Math.abs(pts0[i].x - pts0[i - 1].x) > 0.00001 ||
                Math.abs(pts0[i].y - pts0[i - 1].y) > 0.00001)
            pts.push(pts0[i]);
    if (pts.length < 2) {
        const p0 = pts0[0] || { x: 0, y: 0 };
        pts = [{ x: p0.x, y: p0.y }, { x: p0.x + 0.001, y: p0.y }];
    }
    const quads = pts.length - 1;
    const pos = new Float32Array(quads * 8);
    const segA = new Float32Array(quads * 8);
    const segB = new Float32Array(quads * 8);
    const index = new Uint32Array(quads * 6);
    for (let k = 0; k < quads; ++k) {
        const p0 = pts[k], p1 = pts[k + 1];
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy);
        const inv = radius / len;
        const ux = dx * inv, uy = dy * inv;   // unit direction * radius
        const nx = -uy, ny = ux;              // unit normal * radius
        const a0x = p0.x - ux, a0y = p0.y - uy; // segment ends extended +/-radius
        const a1x = p1.x + ux, a1y = p1.y + uy;
        const v = k * 8;
        pos[v] = a0x - nx; pos[v + 1] = a0y - ny;
        pos[v + 2] = a0x + nx; pos[v + 3] = a0y + ny;
        pos[v + 4] = a1x - nx; pos[v + 5] = a1y - ny;
        pos[v + 6] = a1x + nx; pos[v + 7] = a1y + ny;
        for (let c = 0; c < 4; ++c) {
            segA[v + 2 * c] = p0.x; segA[v + 2 * c + 1] = p0.y;
            segB[v + 2 * c] = p1.x; segB[v + 2 * c + 1] = p1.y;
        }
        const t = k * 6, w = k * 4;
        index[t] = w; index[t + 1] = w + 1; index[t + 2] = w + 2;
        index[t + 3] = w + 2; index[t + 4] = w + 1; index[t + 5] = w + 3;
    }
    return { pos, segA, segB, index, quads };
}

function boundsOf(pos) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pos.length; i += 2) {
        if (pos[i] < x0) x0 = pos[i];
        if (pos[i] > x1) x1 = pos[i];
        if (pos[i + 1] < y0) y0 = pos[i + 1];
        if (pos[i + 1] > y1) y1 = pos[i + 1];
    }
    return { x0, y0, x1, y1 };
}

// Prepass buffers are sized for the full path: a partial path never has
// more points than the grid it is cut from (partialPoints keeps <= n).
function makePrepassGeometry(quadCap) {
    const g = new PIXI.Geometry();
    g.addAttribute('position', new Float32Array(quadCap * 8), 2);
    g.addAttribute('segA', new Float32Array(quadCap * 8), 2);
    g.addAttribute('segB', new Float32Array(quadCap * 8), 2);
    g.addIndex(new Uint32Array(quadCap * 6));
    return g;
}

function makeCompositeGeometry(b) {
    const g = new PIXI.Geometry();
    g.addAttribute('position', new Float32Array([
        b.x0, b.y0, b.x1, b.y0, b.x0, b.y1, b.x1, b.y1,
    ]), 2);
    g.addAttribute('aUv', new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2);
    g.addIndex([0, 1, 2, 2, 1, 3]);
    return g;
}

function getRenderer() {
    try {
        if (typeof window === 'undefined' || !window.app) return null;
        return window.app.renderer || null;
    } catch (e) {
        return null;
    }
}

// Coverage texture pixel size: one texel per device pixel of playfield
// (so the composite needs no resolution over its bilinear upscale), with
// a hard cap so a playfield-spanning slider on a huge display cannot
// allocate an absurd texture. Falls back to 1 texel per osu pixel until
// the renderer is known (headless tests, app still booting); the size is
// re-checked every sync, so the texture upgrades itself in place.
const MAX_RT_DIM = 2048;
function coverageSize(bounds, renderer, T) {
    let s = 1;
    if (renderer && T) {
        const rw = Number(renderer.width), rh = Number(renderer.height);
        if (rw > 0 && rh > 0)
            s = Math.max(Math.abs(T.dx) * rw / 2, Math.abs(T.dy) * rh / 2);
    }
    if (!(s > 0)) s = 1;
    const w = Math.min(MAX_RT_DIM, Math.max(1, Math.ceil((bounds.x1 - bounds.x0) * s)));
    const h = Math.min(MAX_RT_DIM, Math.max(1, Math.ceil((bounds.y1 - bounds.y0) * s)));
    return [w, h];
}

// Updated SliderMesh class using ES6 class syntax and extending PIXI.Container.
class SliderMesh extends PIXI.Container {
    constructor(curve, radius, tintid) {
        super();
        this.curve = curve;
        this.radius = radius;
        this.tintid = tintid;
        this.alpha = 1.0;
        this.startt = 0.0;
        this.endt = 1.0;

        // Fixed-capacity prepass buffers; the full path is the largest
        // state (partial paths are cut from the same grid).
        this.quadCap = Math.max(1, Math.max(2, curve.curve.length) - 1);
        const full = capsuleQuads(curve.curve, radius);
        this.bounds = boundsOf(full.pos);
        this.prepassGeom = makePrepassGeometry(this.quadCap);
        this.prepassMesh = null;
        this.prepassShader = null;
        this.prepassRoot = null;

        this.mesh = null;
        this.meshShader = null;
        this.meshGeom = null;
        this.rt = null;
        this.rtW = 0;
        this.rtH = 0;

        this.geoKey = null;  // "full" | "startt,endt": what the prepass shows
        this.rtDirty = true; // coverage texture must be re-rendered
        this.uploadCapsules(full);
        this.geoKey = "full";
        this.ensureMeshes();
    }

    // Shared GPU state lives on the prototype (initialize/resetTransform
    // are called on SliderMesh.prototype, mirroring the old pattern);
    // per-slider meshes build lazily once it exists.
    ensureMeshes() {
        if (this.mesh) return;
        const P = SliderMesh.prototype;
        if (!P.glProgram || !P.prepassProgram || !P.sliderTexture) return;

        this.prepassShader = new PIXI.Shader({
            glProgram: P.prepassProgram,
            resources: {
                prepassUniforms: makePrepassUniforms(this.bounds, this.radius),
            },
        });
        this.prepassMesh = new PIXI.Mesh({
            geometry: this.prepassGeom,
            shader: this.prepassShader,
        });
        // MAX blending merges overlapping capsules into one coverage
        // field (ONE/ONE/MAX); the stage never sees this container.
        this.prepassMesh.blendMode = 'max';
        this.prepassRoot = new PIXI.Container();
        this.prepassRoot.addChild(this.prepassMesh);

        this.ensureRenderTarget();
    }

    initialize(colors, radius, transform, SliderTrackOverride, SliderBorder) {
        const P = SliderMesh.prototype;
        P.ncolors = colors.length;
        const td = newTextureData(colors, SliderTrackOverride, SliderBorder);
        P.sliderTexture = new PIXI.Texture({
            // the gradient buffer is already premultiplied (RGB *= A
            // above): declaring it avoids a second premultiply on upload,
            // which darkened/saturated every slider (v8 premultiplies
            // "premultiply-alpha-on-upload" data by default)
            source: new PIXI.BufferImageSource({ resource: td.data, width: td.width, height: td.height, alphaMode: 'premultiplied-alpha' }),
        });
        if (!P.glProgram) {
            P.glProgram = new PIXI.GlProgram({ name: 'slider', vertex: vertexSrc, fragment: fragmentSrc });
        }
        if (!P.prepassProgram) {
            P.prepassProgram = new PIXI.GlProgram({ name: 'slider-prepass', vertex: prepassVertexSrc, fragment: prepassFragmentSrc });
        }
        P.baseTransform = transform;
    }

    resetTransform(transform) {
        SliderMesh.prototype.baseTransform = transform;
    }

    // Push per-frame state (called every frame from updateSlider): the
    // visibility/geometry choice for startt/endt, then the coverage
    // re-render only when the prepass actually changed. The playfield
    // transform is applied by the composite vertex shader, so a resize
    // never needs a new coverage texture unless its pixel size changed.
    sync() {
        if (this.destroyed) return;
        this.ensureMeshes();
        const T = SliderMesh.prototype.baseTransform;
        if (!T || !this.mesh) return;

        let show = true;
        let fromT = null, toT = null; // fromT === null: the full path
        if (this.startt === 0.0 && this.endt === 1.0) {
            // complete slider: full path
        } else if (this.endt === 1.0) {
            if (this.startt !== 1.0) { fromT = this.startt; toT = 1.0; }
            else show = false;
        } else if (this.startt === 0.0) {
            if (this.endt !== 0.0) { fromT = 0.0; toT = this.endt; }
            else show = false;
        } else {
            console.error("can't snake both end of slider");
            show = false;
        }
        this.mesh.visible = show;
        if (!show) return;

        if (this.rebuildGeometry(fromT, toT)) this.rtDirty = true;
        this.ensureRenderTarget();

        const u = this.meshShader.resources.sliderUniforms.uniforms;
        u.alpha = this.alpha;
        // texel center of this slider's LUT row (linear filtering would
        // otherwise blend it half-way into the neighboring combo row)
        u.texturepos = (this.tintid + 0.5) / SliderMesh.prototype.ncolors;
        u.dx = T.dx;
        u.dy = T.dy;
        u.ox = T.ox;
        u.oy = T.oy;

        if (this.rtDirty) {
            const renderer = getRenderer();
            if (renderer) {
                renderer.render({
                    container: this.prepassRoot,
                    target: this.rt,
                    clear: true,
                    clearColor: 0x000000,
                });
                this.rtDirty = false;
            }
        }
    }

    // Show the prepass for [fromT, toT] (null = full path) unless it
    // already shows it; returns true if the geometry changed.
    rebuildGeometry(fromT, toT) {
        const key = fromT === null ? "full" : fromT + "," + toT;
        if (key === this.geoKey) return false;
        const pts = fromT === null ? this.curve.curve
            : partialPoints(this.curve.curve, fromT, toT);
        const out = capsuleQuads(pts, this.radius);
        // Cannot happen within the capacity bounds (a partial path never
        // exceeds the grid it is cut from); keeps the previous frame.
        if (out.quads > this.quadCap) return false;
        this.uploadCapsules(out);
        this.geoKey = key;
        return true;
    }

    uploadCapsules(out) {
        const g = this.prepassGeom;
        const pos = g.getBuffer('position').data;
        const segA = g.getBuffer('segA').data;
        const segB = g.getBuffer('segB').data;
        pos.set(out.pos);
        segA.set(out.segA);
        segB.set(out.segB);
        g.getBuffer('position').update();
        g.getBuffer('segA').update();
        g.getBuffer('segB').update();
        const idx = g.indexBuffer.data;
        idx.set(out.index);
        idx.fill(0, out.index.length); // unused slots degenerate to tris of one vertex
        g.indexBuffer.update();
    }

    // (Re)create the coverage texture when its pixel size changes — on
    // the first sync with a live renderer and on window/resolution
    // changes. The composite binds the texture, so it is rebuilt too.
    ensureRenderTarget() {
        const P = SliderMesh.prototype;
        const [w, h] = coverageSize(this.bounds, getRenderer(), P.baseTransform);
        if (this.rt && this.rtW === w && this.rtH === h) return;
        if (this.rt) {
            try { this.rt.destroy(true); } catch (e) { /* ignore */ }
        }
        this.rt = PIXI.RenderTexture.create({ width: w, height: h });
        this.rtW = w;
        this.rtH = h;
        this.buildComposite();
        this.rtDirty = true;
    }

    // The visible pass: bounds quad sampling the coverage texture
    // through the gradient LUT. Rebuilt whenever the coverage texture is
    // (the shader owns the texture reference).
    buildComposite() {
        const P = SliderMesh.prototype;
        const drop = (mesh, shader, geom) => {
            try { if (mesh) this.removeChild(mesh); } catch (e) { /* ignore */ }
            try { if (mesh) mesh.destroy(); } catch (e) { /* ignore */ }
            try { if (shader) shader.destroy(); } catch (e) { /* ignore */ }
            try { if (geom) geom.destroy(); } catch (e) { /* ignore */ }
        };
        drop(this.mesh, this.meshShader, this.meshGeom);
        this.mesh = null;
        this.meshShader = null;
        this.meshGeom = null;

        this.meshGeom = makeCompositeGeometry(this.bounds);
        this.meshShader = new PIXI.Shader({
            glProgram: P.glProgram,
            resources: {
                sliderUniforms: makeCompositeUniforms(),
                uCoverage: this.rt.source,
                uSampler2: P.sliderTexture.source,
            },
        });
        this.mesh = new PIXI.Mesh({ geometry: this.meshGeom, shader: this.meshShader });
        this.mesh.visible = false;
        this.addChild(this.mesh);
    }

    destroy(options) {
        const drop = (fn) => { try { fn(); } catch (e) { /* ignore */ } };
        drop(() => { if (this.mesh) this.removeChild(this.mesh); });
        drop(() => { if (this.mesh) this.mesh.destroy(); });
        this.mesh = null;
        drop(() => { if (this.meshShader) this.meshShader.destroy(); });
        this.meshShader = null;
        drop(() => { if (this.meshGeom) this.meshGeom.destroy(); });
        this.meshGeom = null;
        drop(() => { if (this.prepassMesh) this.prepassMesh.destroy(); });
        this.prepassMesh = null;
        drop(() => { if (this.prepassRoot) this.prepassRoot.destroy(); });
        this.prepassRoot = null;
        drop(() => { if (this.prepassShader) this.prepassShader.destroy(); });
        this.prepassShader = null;
        drop(() => { if (this.prepassGeom) this.prepassGeom.destroy(); });
        this.prepassGeom = null;
        drop(() => { if (this.rt) this.rt.destroy(true); }); // true: free the GPU source too
        this.rt = null;
        super.destroy(options);
    }
}
try{ window.partialPoints = typeof partialPoints !== "undefined" ? partialPoints : window.partialPoints; }catch(e){}
try{ window.SliderMesh = typeof SliderMesh !== "undefined" ? SliderMesh : window.SliderMesh; }catch(e){}


// ===== osu.js =====
//import OsuAudio from './osu-audio.js';
//import LinearBezier from './curves/LinearBezier.js';
//import CircumscribedCircle from './curves/CircumscribedCircle.js';
// NOTE: `_` (underscore) is a global from scripts/lib/underscore.js,
// loaded as a classic script before the game entry module.
    var HIT_TYPE_CIRCLE = 1,
        HIT_TYPE_SLIDER = 2,
        HIT_TYPE_NEWCOMBO = 4,
        HIT_TYPE_SPINNER = 8;

    function Track(zip, track) {
        var self = this;
        this.track = track;
        this.zip = zip;

        this.ondecoded = null;

        this.general = {};
        this.metadata = {};
        this.difficulty = {};
        this.colors = [];
        this.events = [];
        this.timingPoints = [];
        this.hitObjects = [];

        this.decode = _.bind(function decode() {
            // Decodes a .osu file
            var lines = self.track.replace("\r", "").split("\n");
            if (lines[0] != "osu file format v14") {
                // TODO: Do we care?
            }
            var section = null;
            var combo = 0, index = 0;
            var forceNewCombo = false;
            for (var i = 0; i < lines.length; i++) {
                var line = lines[i].trim();
                if (line === "") continue;
                if (line.indexOf("//") === 0) continue;
                if (line.indexOf("[") === 0) {
                    section = line;
                    continue;
                }
                switch (section) {
                    case "[General]":
                        var key = line.substr(0, line.indexOf(":"));
                        var value = line.substr(line.indexOf(":") + 1).trim();
                        if (isNaN(value)) {
                            self.general[key] = value;
                        } else {
                            self.general[key] = (+value);
                        }
                        break;
                    case "[Metadata]":
                        var key = line.substr(0, line.indexOf(":"));
                        var value = line.substr(line.indexOf(":") + 1).trim();
                        self.metadata[key] = value;
                        break;
                    case "[Events]":
                        self.events.push(line.split(","));
                        break;
                    case "[Difficulty]":
                        var parts = line.split(":");
                        var value = parts[1].trim();
                        if (isNaN(value)) {
                            self.difficulty[parts[0]] = value;
                        } else {
                            self.difficulty[parts[0]] = (+value);
                        }
                        break;
                    case "[TimingPoints]":
                        var parts = line.split(",");
                        var t = {
                            offset: +parts[0],
                            millisecondsPerBeat: +parts[1],
                            meter: +parts[2],
                            sampleSet: +parts[3],
                            sampleIndex: +parts[4],
                            volume: +parts[5],
                            uninherited: +parts[6],
                            kaiMode: +parts[7]
                        };
                        // fallback to default set if sampleset is illegal
                        if (t.sampleSet>3) t.sampleSet = 0;
                        if (t.millisecondsPerBeat < 0) {
                            t.uninherited = 0;
                        }
                        self.timingPoints.push(t);
                        break;
                    case "[Colours]":
                        var parts = line.split(":");
                        var key = parts[0].trim();
                        var value = parts[1].trim();
                        if (key == "SliderTrackOverride")
                            self.colors.SliderTrackOverride = value.split(',');
                        else if (key == "SliderBorder")
                            self.colors.SliderBorder = value.split(',');
                        else self.colors.push(value.split(','));
                        break;
                    case "[HitObjects]":
                        var parts = line.split(",");
                        var hit = {
                            x: +parts[0],
                            y: +parts[1],
                            time: +parts[2],
                            type: +parts[3],
                            hitSound: +parts[4]
                        };
                        // Handle combos
                        if ((hit.type & HIT_TYPE_NEWCOMBO) > 0 || forceNewCombo) {
                            combo++;
                            combo += (hit.type>>4)&7; // combo skip
                            index = 0;
                        }
                        forceNewCombo = false;
                        hit.combo = combo;
                        hit.index = index++;

                        // Decode specific hit object type
                        if ((hit.type & HIT_TYPE_CIRCLE) > 0) {
                            hit.type = "circle";
                            // parse hitSample
                            const hitSample = (parts.length > 5? parts[5]: '0:0:0:0:').split(":");
                            hit.hitSample = {
                                normalSet: +hitSample[0],
                                additionSet: +hitSample[1],
                                index: +hitSample[2],
                                volume: +hitSample[3],
                                filename: hitSample[4]
                            };
                        } else if ((hit.type & HIT_TYPE_SLIDER) > 0) {
                            hit.type = "slider";
                            var sliderKeys = parts[5].split("|");
                            hit.sliderType = sliderKeys[0];
                            hit.keyframes = [];
                            for (var j = 1; j < sliderKeys.length; j++) {
                                var p = sliderKeys[j].split(":");
                                hit.keyframes.push({ x: +p[0], y: +p[1] });
                            }
                            hit.repeat = +parts[6];
                            hit.pixelLength = +parts[7];

                            if (parts.length > 8) {
                                hit.edgeHitsounds = parts[8].split("|").map(Number);
                            }
                            else {
                                hit.edgeHitsounds = new Array();
                                for (var wdnmd=0; wdnmd<hit.repeat+1; wdnmd++)
                                    hit.edgeHitsounds.push(0);
                            }

                            hit.edgeSets = new Array();
                            for (var wdnmd=0; wdnmd<hit.repeat+1; wdnmd++)
                                hit.edgeSets.push({
                                    normalSet: 0,
                                    additionSet: 0
                                });
                            if (parts.length > 9) {
                                var additions = parts[9].split("|");
                                for (var wdnmd=0; wdnmd<additions.length; wdnmd++) {
                                    var sets = additions[wdnmd].split(":");
                                    hit.edgeSets[wdnmd].normalSet = +sets[0];
                                    hit.edgeSets[wdnmd].additionSet = +sets[1]
                                }
                            }
                            // parse hitSample
                            const hitSample = (parts.length > 10? parts[10]: '0:0:0:0:').split(":");
                            hit.hitSample = {
                                normalSet: +hitSample[0],
                                additionSet: +hitSample[1],
                                index: +hitSample[2],
                                volume: +hitSample[3],
                                filename: hitSample[4]
                            };
                        } else if ((hit.type & HIT_TYPE_SPINNER) > 0) {
                            if (hit.type & HIT_TYPE_NEWCOMBO)
                                combo--;
                            hit.combo = combo - ((hit.type>>4)&7); // force in same combo
                            forceNewCombo = true; // force next object in new combo
                            hit.type = "spinner";
                            hit.endTime = +parts[5];
                            if (hit.endTime < hit.time)
                                hit.endTime = hit.time + 1;
                            // parse hitSample
                            const hitSample = (parts.length > 6? parts[6]: '0:0:0:0:').split(":");
                            hit.hitSample = {
                                normalSet: +hitSample[0],
                                additionSet: +hitSample[1],
                                index: +hitSample[2],
                                volume: +hitSample[3],
                                filename: hitSample[4]
                            };
                        } else {
                            console.log("Attempted to decode unknown hit object type " + hit.type + ": " + line);
                        }
                        // fallback to default set if sampleset is illegal
                        if (hit.hitSample && hit.hitSample.normalSet > 3)
                            hit.hitSample.normalSet = 0;
                        if (hit.hitSample && hit.hitSample.additionSet > 3)
                            hit.hitSample.additionSet = 0;
                        // A single NaN coordinate/time poisons the whole game
                        // clock (NaN timers, frozen objects). Drop it loudly.
                        if (!Number.isFinite(hit.x) || !Number.isFinite(hit.y) || !Number.isFinite(hit.time)) {
                            console.warn("[preproc]", "dropping hit object with non-finite x/y/time:", line);
                            break;
                        }
                        if (hit.type === "slider") {
                            if (!Number.isFinite(hit.repeat) || hit.repeat < 1) {
                                console.warn("[preproc]", "clamping bad slider repeat:", line);
                                hit.repeat = 1;
                            }
                            if (!Number.isFinite(hit.pixelLength) || hit.pixelLength < 0) {
                                console.warn("[preproc]", "clamping bad slider length:", line);
                                hit.pixelLength = 0;
                            }
                        }
                        if (hit.type === "spinner" && !Number.isFinite(hit.endTime)) {
                            console.warn("[preproc]", "dropping spinner with bad endTime:", line);
                            break;
                        }
                        self.hitObjects.push(hit);
                        break;
                }
            }
            // Make some corrections
            if (typeof this.general.PreviewTime === "number") {
                this.general.PreviewTime /= 10;
                if (this.hitObjects.length && this.general.PreviewTime > this.hitObjects[0].time) {
                    this.general.PreviewTime = 0;
                }
            } else {
                this.general.PreviewTime = -1;
            }
            // osu! defaults for missing fields (old/partial maps)
            if (typeof this.general.StackLeniency !== "number" || isNaN(this.general.StackLeniency))
                this.general.StackLeniency = 0.7;
            if (typeof this.general.Mode !== "number")
                this.general.Mode = 0;
            if (!this.difficulty.SliderMultiplier || !(this.difficulty.SliderMultiplier > 0))
                this.difficulty.SliderMultiplier = 1.4;
            if (!this.difficulty.SliderTickRate || !(this.difficulty.SliderTickRate > 0))
                this.difficulty.SliderTickRate = 1;
            if (this.timingPoints.length === 0) {
                console.warn("[preproc]", "no timing points, injecting 120bpm default");
                this.timingPoints.push({
                    offset: 0,
                    millisecondsPerBeat: 500,
                    meter: 4,
                    sampleSet: 0,
                    sampleIndex: 0,
                    volume: 100,
                    uninherited: 1,
                    kaiMode: 0,
                    trueMillisecondsPerBeat: 500
                });
            }

            // complete with default values
            if (this.colors.length === 0) {
                this.colors = [
                    [96,159,159],
                    [192,192,192],
                    [128,255,255],
                    [139,191,222]
                ];
            }
            // background video (first Video event, if any)
            self.video = null;
            for (let vi = 0; vi < self.events.length; ++vi) {
                const ev = self.events[vi];
                if (!ev || !ev.length) continue;
                const etype = String(ev[0]).trim().toLowerCase();
                if (etype === "video" || etype === "1") {
                    let file = String(ev[2] || "").trim();
                    if (file.length >= 2 && file[0] === '"' && file[file.length - 1] === '"') {
                        file = file.slice(1, -1);
                    }
                    if (file) {
                        self.video = { filename: file, offset: +(ev[1] || 0) || 0 };
                    }
                    break;
                }
            }
            if (this.difficulty.OverallDifficulty) {
                this.difficulty.HPDrainRate = this.difficulty.HPDrainRate || this.difficulty.OverallDifficulty;
                this.difficulty.CircleSize = this.difficulty.CircleSize || this.difficulty.OverallDifficulty;
                this.difficulty.ApproachRate = this.difficulty.ApproachRate || this.difficulty.OverallDifficulty;
            } else {
                console.warn("[preproc]","Overall Difficulty undefined");
            }

            // calculate inherited timing points
            // trueMillisecondsPerBeat represents BPM for song, which affects tick rate
            // millisecondsPerBeat, which affects slider velocity
            var last = this.timingPoints[0];
            for (var i = 0; i < this.timingPoints.length; i++) {
                var point = this.timingPoints[i];
                if (point.uninherited === 0) {
                    point.uninherited = 1;
                    point.millisecondsPerBeat *= -0.01 * last.millisecondsPerBeat;
                    point.trueMillisecondsPerBeat = last.trueMillisecondsPerBeat;
                } else {
                    last = point;
                    point.trueMillisecondsPerBeat = point.millisecondsPerBeat;
                }
            }
            preallocateTiming(this);
            // calculate end time of each hit object
            for (let i = 0; i < this.hitObjects.length; i++) {
                let hit = this.hitObjects[i];
                if (hit.type == "circle") hit.endTime = hit.time;
                if (hit.type == "slider") {
                    hit.sliderTime = hit.timing.millisecondsPerBeat * (hit.pixelLength / this.difficulty.SliderMultiplier) / 100;
                    hit.sliderTimeTotal = hit.sliderTime * hit.repeat;
                    hit.endTime = hit.time + hit.sliderTimeTotal;
                }
                // spinners already have an endTime
            }
            if (this.hitObjects.length === 0) {
                console.error("[preproc]", "track has no hit objects");
                this.length = 0;
            } else {
                // just give an estimated track length
                this.length = Math.round((this.hitObjects[this.hitObjects.length-1].endTime)/1000+1.5);
            }

            calculateCurve(this);
            // stack hitobjects
            stackHitObjects(this);

            // callback
            if (this.ondecoded !== null) {
                this.ondecoded(this);
            }
        }, this);
    }

    function Osu(zip) {
        var self = this;
        this.zip = zip;
        this.song = null;
        this.ondecoded = null;
        this.onready = null;
        this.tracks = [];

        var count = 0;
        this.track_decoded = function() {
            count++;
            if (count == self.raw_tracks.length) {
                if (self.ondecoded !== null) {
                    self.ondecoded(this);
                }
            }
        };

        this.load = function load() {
            self.raw_tracks = _.filter(this.zip.children, function(c) {
                return c.name.length >= 4 && c.name.indexOf(".osu") === c.name.length - 4;
            });

            if (_.isEmpty(self.raw_tracks)) {
                self.onerror("No .osu files found!");
            } else {
                _.each(self.raw_tracks, function (t) {
                    console.log("attemping loading track:", t.name)
                    t.getText(function (text) {
                        // NOTE: use self.zip, not this.zip: zip-fs invokes
                        // this callback unbound, and under ES-module strict
                        // mode `this` stays undefined (sloppy mode used to
                        // coerce it to window, hiding the bug).
                        var track = new Track(self.zip, text);
                        self.tracks.push(track);
                        track.ondecoded = self.track_decoded;
                        track.decode();
                    })
                });
            }
        };

        this.getCoverSrc = function(img) {
            let fileentry = null;
            try {
                var file = this.tracks[0].events[0][2];
                if (this.tracks[0].events[0][0] === "Video") {
                    file = this.tracks[0].events[1][2];
                }
                file = file.substr(1, file.length - 2);
                fileentry = this.zip.getChildByName(file);
            }
            catch (error) {
                console.error(error);
                fileentry = null;
            }
            if (fileentry) {
                fileentry.getBlob("image/jpeg", function (blob) {
                    img.src = URL.createObjectURL(blob);
                });
            } else {
                img.src = "skin/defaultbg.jpg";
            }
        };

        // Fetch a background video blob for a track with parsed video info.
        // cb(blob|null): null when absent/unreadable. Lookup is
        // case-insensitive (zips disagree with .osu casing all the time).
        this.getVideoFile = function (track, cb) {
            try {
                if (!track || !track.video || !track.video.filename) {
                    if (typeof cb === "function") cb(null);
                    return;
                }
                const VIDEO_MIME = {
                    ".mp4": "video/mp4", ".m4v": "video/x-m4v",
                    ".mov": "video/quicktime", ".webm": "video/webm",
                    ".ogv": "video/ogg", ".ogg": "video/ogg",
                    ".avi": "video/x-msvideo", ".mkv": "video/x-matroska",
                };
                const want = track.video.filename.toLowerCase();
                let entry = null;
                try { entry = this.zip.getChildByName(track.video.filename); } catch (e) { entry = null; }
                if (!entry && this.zip && this.zip.children) {
                    for (let i = 0; i < this.zip.children.length; ++i) {
                        const c = this.zip.children[i];
                        if (c && c.name && c.name.toLowerCase() === want) { entry = c; break; }
                    }
                }
                if (!entry && this.zip && this.zip.children) {
                    // basename fallback (subfolders, mirrors renaming paths)
                    const base = want.split(/[\\/]/).pop();
                    for (let i = 0; i < this.zip.children.length; ++i) {
                        const c = this.zip.children[i];
                        if (c && c.name && c.name.toLowerCase().split(/[\\/]/).pop() === base) { entry = c; break; }
                    }
                }
                if (!entry) {
                    if (typeof cb === "function") cb(null);
                    return;
                }
                const dot = want.lastIndexOf(".");
                const mime = (dot !== -1 && VIDEO_MIME[want.substr(dot)]) || "video/mp4";
                entry.getBlob(mime, function (blob) {
                    if (typeof cb === "function") cb(blob || null);
                });
            } catch (e) {
                console.error("getVideoFile failed", e);
                if (typeof cb === "function") cb(null);
            }
        };

        this.requestStar = function() {
            let xhr = new XMLHttpRequest();
            xhr.open("GET", getInfoUrl(this.tracks[0].metadata.BeatmapSetID));
            xhr.responseType = 'text';
            let self = this;
            xhr.onload = function() {
                let info = JSON.parse(xhr.response);
                if (info.status == 0) {
                    for (let i=0; i<info.data.length; ++i) {
                        for (let j=0; j<self.tracks.length; ++j) {
                            if (self.tracks[j].metadata.BeatmapID == info.data[i].bid) {
                                self.tracks[j].difficulty.star = info.data[i].star;
                                self.tracks[j].length = info.data[i].length;
                            }
                        }
                    }
                }
            }
            xhr.send();
        }

        this.filterTracks = function() {
            self.tracks = self.tracks.filter(function(t){ return t.general.Mode == 0; });
        }
        this.sortTracks = function() {
            self.tracks.sort(function(a,b){
                return a.difficulty.OverallDifficulty - b.difficulty.OverallDifficulty;
            });
        }

        // Find the audio entry for a track, tolerating the naming drift
        // seen in the wild (case, subfolders, re-encoded extensions).
        // Returns the entry or null (never throws).
        this.findAudioEntry = function (track) {
            try {
                track = track || self.tracks[0];
                if (!track || !self.zip || !self.zip.children) return null;
                const want = String(track.general.AudioFilename || "").toLowerCase();
                if (!want) return null;
                const base = want.split(/[\\/]/).pop();
                const isAudio = (n) => /\.(mp3|ogg|oga|wav|flac|m4a|opus)$/.test(n);
                return _.find(self.zip.children, (c) => c.name.toLowerCase() === want)
                    || _.find(self.zip.children, (c) => c.name.toLowerCase().split(/[\\/]/).pop() === base)
                    || _.find(self.zip.children, (c) => isAudio(c.name.toLowerCase()))
                    || null;
            } catch (e) {
                console.error("findAudioEntry failed", e);
                return null;
            }
        };

        this.load_mp3 = function load_mp3(track) {
            track = track || self.tracks[0];
            const audioFailed = (why) => {
                console.error("audio load failed:", why);
                if (typeof showErrorToast === "function") {
                    showErrorToast("This download has no playable audio (" + why + "). Try re-downloading the map.");
                }
                // abort cleanly instead of a frozen black game view with
                // cascading input errors (osu.audio stays undefined there)
                try { if (window.quitGame) window.quitGame(); } catch (e) { /* ignore */ }
            };
            var mp3_raw = self.findAudioEntry(track);
            if (!mp3_raw) {
                audioFailed(track.general.AudioFilename || "missing filename");
                return false;
            }
            mp3_raw.getBlob("audio/mpeg", function(blob) {
                if (!blob) {
                    audioFailed("unreadable audio blob");
                    return;
                }
                var reader = new FileReader();
                reader.onload = function(e) {
                    var buffer = e.target.result;
                    if (!buffer) {
                        audioFailed("empty audio data");
                        return;
                    }
                    console.log("Loaded blob");
                    self.audio = new OsuAudio(mp3_raw.name.toLowerCase(), buffer, function() {
                        if (self.onready) {
                            self.onready();
                        }
                    });
                };
                try {
                    reader.readAsArrayBuffer(blob);
                } catch (e) {
                    audioFailed("unreadable audio blob");
                }
            });
            return true;
        }
    }

window.Track = Track;

    // DT/NC support: compress (rate>1) or expand (rate<1) chart times onto
    // the rate-adjusted audio clock. Returns fresh { hits, timingPoints };
    // inputs are never mutated so retries (which reuse the decoded track)
    // stay idempotent. Judgement/approach windows are intentionally NOT
    // scaled: like stable osu!, OD/AR ms-windows are rate-independent.
    function preallocateTiming(track) {
        let currentTimingIndex = 0;
        for (let i=0; i<track.hitObjects.length; ++i) {
            while (currentTimingIndex + 1 < track.timingPoints.length && track.timingPoints[currentTimingIndex + 1].offset <= track.hitObjects[i].time) {
                currentTimingIndex += 1;
            }
            track.hitObjects[i].timing = track.timingPoints[currentTimingIndex];
        }
    }

    function calculateCurve(track) {
        for (let i=0; i<track.hitObjects.length; ++i) {
            let hit = track.hitObjects[i];
            if (hit.type == "slider") {
                if (hit.sliderType === "P" && hit.keyframes.length == 2) {
                    // handle straight P slider
                    // Vec2f nora = new Vec2f(sliderX[0] - x, sliderY[0] - y).nor();
                    // Vec2f norb = new Vec2f(sliderX[0] - sliderX[1], sliderY[0] - sliderY[1]).nor();
                    // if (Math.abs(norb.x * nora.y - norb.y * nora.x) < 0.00001)
                    //     return new LinearBezier(this, false, scaled);  // vectors parallel, use linear bezier instead
                    // else
                    hit.curve = new CircumscribedCircle(hit);
                    if (hit.curve.length == 0) // (not sure here) fallback
                        hit.curve = new LinearBezier(hit, hit.sliderType === "L");
                }
                else {
                    if (hit.sliderType == "C")
                        console.warn("[curve]",track.metadata.BeatmapID || track.metadata.Title + '/' + track.metadata.Version, "Catmull curve unsupported. fallback to bezier");
                    hit.curve = new LinearBezier(hit, hit.sliderType === "L");
                }
                if (hit.curve.length < 2) // (not sure here)
                    console.error("[curve] slider curve calculation failed");
            }
        }
    }


    function stackHitObjects(track) {
        // stack coinciding objects to make them easier to see.
        // stacked objects form chains (probably not with consecutive index)
        const AR = track.difficulty.ApproachRate;
        const approachTime = AR<5? 1800-120*AR: 1950-150*AR;
        const stackDistance = 3;
        const stackThreshold = approachTime * track.general.StackLeniency;

        // time interval between hitobject A and hitobject B
        // (it's guaranteed that A and B are not spinners)
        function getintv(A, B) {
            let endTime = A.time;
            if (A.type == "slider") {
                // add slider duration
                endTime += A.repeat * A.timing.millisecondsPerBeat * (A.pixelLength / track.difficulty.SliderMultiplier) / 100;
            }
            return B.time - endTime;
        }
        // distance (in osu! pixels) between hitobject A and hitobject B
        // (it's guaranteed that A and B are not spinners)
        function getdist(A, B) {
            let x = A.x;
            let y = A.y;
            if (A.type == "slider" && (A.repeat%2==1)) {
                x = A.curve.curve[A.curve.curve.length-1].x;
                y = A.curve.curve[A.curve.curve.length-1].y;
            }
            return Math.hypot(x-B.x, y-B.y);
        }

        let chains = new Array(); // array of chains represented by array of index
        let stacked = new Array(track.hitObjects.length); // whether a hitobject has been added to chains
        stacked.fill(false);
        for (let i=0; i<track.hitObjects.length; ++i)
        {
            if (stacked[i]) continue;
            let hitI = track.hitObjects[i];
            if (hitI.type == "spinner") continue;
            // start a new chain
            stacked[i] = true;
            let newchain = [hitI];
            // finding chain starting from hitI
            for (let j=i+1; j<track.hitObjects.length; ++j)
            {
                let hitJ = track.hitObjects[j];
                if (hitJ.type == "spinner") break;
                if (getintv(newchain[newchain.length-1], hitJ) > stackThreshold) break;
                // append hitJ to the chain if it's close in space & time
                if (getdist(newchain[newchain.length-1], hitJ) <= stackDistance) {
                    // first check if hitJ is already stacked
                    if (stacked[j]) {
                        // intersecting with a previous chain.
                        // this shouldn't happen in a usual beatmap.
                        console.warn("[preproc]",track.metadata.BeatmapID || track.metadata.Title + '/' + track.metadata.Version, "object stacks intersecting", i, j);
                        // quit stacking
                        break;
                    }
                    stacked[j] = true;
                    newchain.push(hitJ);
                }
            }
            if (newchain.length > 1) { // just ignoring one-element chains
                chains.push(newchain);
            }
        }
        // stack offset
        const stackScale = (1.0 - 0.7 * (track.difficulty.CircleSize - 5) / 5) / 2;
        const scaleX = stackScale * 6.4;
        const scaleY = stackScale * 6.4;
        function movehit(hit, dep) {
            hit.x += scaleX * dep;
            hit.y += scaleY * dep;
            if (hit.type == "slider") {
                for (let j=0; j<hit.keyframes.length; ++j) {
                    hit.keyframes[j].x += scaleX * dep;
                    hit.keyframes[j].y += scaleY * dep;
                }
                for (let j=0; j<hit.curve.curve.length; ++j) {
                    hit.curve.curve[j].x += scaleX * dep;
                    hit.curve.curve[j].y += scaleY * dep;
                }
            }
        }
        for (let i=0; i<chains.length; ++i) {
            if (chains[i][0].type == "slider") {
                // fix this slider and move objects below
                for (let j=0, dep=0; j<chains[i].length; ++j) {
                    movehit(chains[i][j], dep);
                    if (chains[i][j].type != "slider" || chains[i][j].repeat%2==0)
                        dep++;
                }
            }
            else {
                // fix object at bottom
                for (let j=0, dep=0; j<chains[i].length; ++j) {
                    let cur = chains[i].length-1-j;
                    if (j>0 && (chains[i][cur].type == "slider" && chains[i][cur].repeat%2==1))
                        dep--;
                    movehit(chains[i][cur], -dep);
                    dep++;
                }
            }
        }
    }
try{ window.Osu = typeof Osu !== "undefined" ? Osu : window.Osu; }catch(e){}


// ===== playerActions.js =====
// Player input handling (ES module). Reads globals playback/game/gfx at event time.
//import * as PIXI from './lib/pixi.mjs';
  var checkClickdown = function checkClickdown() {
    // Ignore clicks while paused or after game end (pause-menu exploit),
    // and while audio is missing (broken load aborts before it exists).
    if (!playback || !playback.osu || !playback.osu.audio) return;
    if (playback.game.paused || playback.ended) return;
    var upcoming = playback.upcomingHits;
    var click = {
      x: playback.game.mouseX,
      y: playback.game.mouseY,
      time: playback.osu.audio.getPosition() * 1000,
    };
    var hit = upcoming.find(inUpcoming(click));
    if (!hit && game.mouse) {
      // if not hit with traditional (lagged) cursor position,
      // try predicted position with more tolerance
      let res = game.mouse(new Date().getTime());
      res.time = click.time;
      hit = upcoming.find(inUpcoming_grace(res));
    }
    if (hit) {
      if (hit.type == "circle" || hit.type == "slider") {
        let points = 50;
        let diff = click.time - hit.time;
        if (Math.abs(diff) < playback.GoodTime) points = 100;
        if (Math.abs(diff) < playback.GreatTime) points = 300;
        playback.hitSuccess(hit, points, click.time);
      }
    }
  };

  var inUpcoming = function (click) {
    return function (hit) {
      var dx = click.x - hit.x;
      var dy = click.y - hit.y;
      return (
        hit.score < 0 &&
        dx * dx + dy * dy < playback.circleRadius * playback.circleRadius &&
        Math.abs(click.time - hit.time) < playback.MehTime
      );
    };
  };
  var inUpcoming_grace = function (predict) {
    return function (hit) {
      var dx = predict.x - hit.x;
      var dy = predict.y - hit.y;
      var r = predict.r + playback.circleRadius;
      let result =
        hit.score < 0 &&
        dx * dx + dy * dy < r * r &&
        Math.abs(predict.time - hit.time) < playback.MehTime;
      if (result) console.log("grace hit");
      return result;
    };
  };

  var playerActions = function (playback) {
    playback.auto = {
      currentObject: null,
      curid: 0,
      lastx: playback.game.mouseX,
      lasty: playback.game.mouseY,
      lasttime: 0,
    };
    if (playback.autoplay) {
      playback.game.updatePlayerActions = autoMod;
    } else if (playback.relax) {
      playback.game.updatePlayerActions = relaxMod;
    } else if (playback.autopilot) {
      playback.game.updatePlayerActions = autopilotMod;
    }

    function relaxMod(time) {
      playback.game.down = true;
      let cur = playback.hits[playback.auto.curid];
      if (!cur) return;
      let finalTime = cur.judgements[cur.judgements.length - 1].finalTime;
      if (cur.score < 0) {
        if (time >= finalTime) {
          playback.auto.curid++;
        } else if (cur.time <= time) {
          checkClickdown();
        }
      } else {
        playback.auto.curid++;
      }
    }

    function autopilotMod(time) {
      const spinRadius = 60;
      let cur = playback.hits[playback.auto.curid];
      if (!cur) return;
      let finalTime = cur.judgements[cur.judgements.length - 1].finalTime;
      let finalScore = cur.judgements[cur.judgements.length - 1].points;

      if (finalScore < 0) {
        if (time >= finalTime) {
          //current obj time out, save status and go to next obj
          playback.auto.curid++;
          playback.auto.lasttime = finalTime;
          playback.auto.lastx = playback.game.mouseX;
          playback.auto.lasty = playback.game.mouseY;
        } else if (cur.type != "circle" && time > cur.time) {
          //moving the cursor on slider or spin
          if (cur.type == "slider") {
            // follow slider ball
            playback.game.mouseX = cur.ball.x || cur.x;
            playback.game.mouseY = cur.ball.y || cur.y;
          } else {
            // spin
            let currentAngle = Math.atan2(
              playback.game.mouseY - cur.y,
              playback.game.mouseX - cur.x
            );
            currentAngle += 0.8;
            playback.game.mouseY = cur.y + spinRadius * Math.sin(currentAngle);
            playback.game.mouseX = cur.x + spinRadius * Math.cos(currentAngle);
          }
        } else {
          //moving the cursor to next obj
          let targX = cur.x;
          let targY = cur.y;
          if (cur.type == "spinner") targY -= spinRadius;
          let t =
            (time - playback.auto.lasttime) /
            Math.max(0, cur.time - playback.auto.lasttime);
          t = Math.max(0, Math.min(1, t));
          t = 0.5 - Math.sin((Math.pow(1 - t, 3) - 0.5) * Math.PI) / 2; // easing
          playback.game.mouseX = t * targX + (1 - t) * playback.auto.lastx;
          playback.game.mouseY = t * targY + (1 - t) * playback.auto.lasty;
        }
      } else {
        //current obj finish, save status and go to next obj
        playback.auto.curid++;
        playback.auto.lasttime = time;
        playback.auto.lastx = playback.game.mouseX;
        playback.auto.lasty = playback.game.mouseY;
      }
    }

    function autoMod(time) {
      const spinRadius = 60;
      let cur = playback.auto.currentObject;
      // auto move cursor
      if (playback.game.down && cur) {
        // already on an object
        if (cur.type == "circle" || time > cur.endTime) {
          // release cursor
          playback.game.down = false;
          playback.auto.currentObject = null;
          playback.auto.lasttime = time;
          playback.auto.lastx = playback.game.mouseX;
          playback.auto.lasty = playback.game.mouseY;
        } else if (cur.type == "slider") {
          // follow slider ball
          playback.game.mouseX = cur.ball.x || cur.x;
          playback.game.mouseY = cur.ball.y || cur.y;
        } else {
          // spin
          let currentAngle = Math.atan2(
            playback.game.mouseY - cur.y,
            playback.game.mouseX - cur.x
          );
          currentAngle += 0.8;
          playback.game.mouseY = cur.y + spinRadius * Math.sin(currentAngle);
          playback.game.mouseX = cur.x + spinRadius * Math.cos(currentAngle);
        }
      }
      // looking for next target
      cur = playback.auto.currentObject;
      while (
        playback.auto.curid < playback.hits.length &&
        playback.hits[playback.auto.curid].time < time
      ) {
        if (playback.hits[playback.auto.curid].score < 0) {
          playback.game.mouseX = playback.hits[playback.auto.curid].x;
          playback.game.mouseY = playback.hits[playback.auto.curid].y;
          if (playback.hits[playback.auto.curid].type == "spinner")
            playback.game.mouseY -= spinRadius;
          playback.game.down = true;
          checkClickdown();
        }
        ++playback.auto.curid;
      }
      if (!cur && playback.auto.curid < playback.hits.length) {
        cur = playback.hits[playback.auto.curid];
        playback.auto.currentObject = cur;
      }
      if (!cur || cur.time > time + playback.approachTime) {
        // no object to click, just rest
        playback.auto.lasttime = time;
        return;
      }
      if (!playback.game.down) {
        // move toward the object
        let targX = cur.x;
        let targY = cur.y;
        if (cur.type == "spinner") targY -= spinRadius;
        let t =
          (time - playback.auto.lasttime) / (cur.time - playback.auto.lasttime);
        t = Math.max(0, Math.min(1, t));
        t = 0.5 - Math.sin((Math.pow(1 - t, 1.5) - 0.5) * Math.PI) / 2; // easing
        playback.game.mouseX = t * targX + (1 - t) * playback.auto.lastx;
        playback.game.mouseY = t * targY + (1 - t) * playback.auto.lasty;

        let diff = time - cur.time;
        if (diff > -8) {
          // click the object
          playback.game.down = true;
          checkClickdown();
        }
      }
    }

    var movehistory = [{ x: 512 / 2, y: 384 / 2, t: new Date().getTime() }];

    playback.game.mouse = function (t) {
      // realtime mouse position prediction algorithm
      let m = movehistory;
      let i = 0;
      while (i < m.length - 1 && m[0].t - m[i].t < 40 && t - m[i].t < 100)
        i += 1;
      let velocity =
        i == 0
          ? { x: 0, y: 0 }
          : {
              x: (m[0].x - m[i].x) / (m[0].t - m[i].t),
              y: (m[0].y - m[i].y) / (m[0].t - m[i].t),
            };
      let dt = Math.min(t - m[0].t + window.currentFrameInterval, 40);
      return {
        x: m[0].x + velocity.x * dt,
        y: m[0].y + velocity.y * dt,
        r:
          Math.hypot(velocity.x, velocity.y) *
          Math.max(t - m[0].t, window.currentFrameInterval),
      };
    };

    var mousemoveCallback = function (e) {
      if (playback.autopilot) return;
      playback.game.mouseX = ((e.clientX - gfx.xoffset) / gfx.width) * 512;
      playback.game.mouseY = ((e.clientY - gfx.yoffset) / gfx.height) * 384;
      movehistory.unshift({
        x: playback.game.mouseX,
        y: playback.game.mouseY,
        t: new Date().getTime(),
      });
      if (movehistory.length > 10) movehistory.pop();
    };
    var mousedownCallback = function (e) {
      if (playback.game.paused || playback.ended) return;
      mousemoveCallback(e);
      if (e.button == 0) {
        if (playback.game.M1down) return;
        playback.game.M1down = true;
      } else if (e.button == 2) {
        if (playback.game.M2down) return;
        playback.game.M2down = true;
      } else return;
      e.preventDefault();
      e.stopPropagation();
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
      checkClickdown();
    };
    var mouseupCallback = function (e) {
      mousemoveCallback(e);
      if (e.button == 0) playback.game.M1down = false;
      else if (e.button == 2) playback.game.M2down = false;
      else return;
      e.preventDefault();
      e.stopPropagation();
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
    };
    var touchmoveCallback = function (e) {
      if (!e.touches || !e.touches[0]) return;
      
      // PREVENT BROWSER SCROLLING
      if (!playback.game.paused && !playback.ended) {
        e.preventDefault(); 
      }

      var touch = e.touches[0];
      playback.game.mouseX = ((touch.clientX - gfx.xoffset) / gfx.width) * 512;
      playback.game.mouseY = ((touch.clientY - gfx.yoffset) / gfx.height) * 384;
      
      movehistory.unshift({
        x: playback.game.mouseX,
        y: playback.game.mouseY,
        t: new Date().getTime(),
      });
      if (movehistory.length > 10) movehistory.pop();
    };
    var touchstartCallback = function (e) {
      if (playback.game.paused || playback.ended) return;
      touchmoveCallback(e);
      if (playback.game.M1down) {
        if (playback.game.M2down) {
          return
        } else {
          playback.game.M2down = true;
        }
      } else {
        playback.game.M1down = true;
      }
      if (!playback.game.paused && !playback.ended) {
        e.preventDefault();
      }
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
      checkClickdown();
    };
    var touchendCallback = function (e) {
      touchmoveCallback(e);
      if (playback.game.M1down) {
        playback.game.M1down = false;
      } else if (playback.game.M2down) {
        playback.game.M2down = false;
      }
      if (!playback.game.paused && !playback.ended) {
        e.preventDefault();
      }
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
    };
    var keydownCallback = function (e) {
      if (playback.game.paused || playback.ended) return;
      if (e.keyCode == playback.game.K1keycode) {
        if (playback.game.K1down) return;
        playback.game.K1down = true;
      } else if (e.keyCode == playback.game.K2keycode) {
        if (playback.game.K2down) return;
        playback.game.K2down = true;
      } else return;
      e.preventDefault();
      e.stopPropagation();
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
      checkClickdown();
    };
    var keyupCallback = function (e) {
      if (e.keyCode == playback.game.K1keycode) playback.game.K1down = false;
      else if (e.keyCode == playback.game.K2keycode)
        playback.game.K2down = false;
      else return;
      e.preventDefault();
      e.stopPropagation();
      playback.game.down =
        playback.game.K1down ||
        playback.game.K2down ||
        playback.game.M1down ||
        playback.game.M2down;
    };

        // --- 1. Movement Listeners (Handle dragging and moving) ---
    // Player moves the cursor in Normal mode and Relax mode.
    if (!playback.autoplay && !playback.autopilot) {
      playback.game.window.addEventListener("mousemove", mousemoveCallback);
      
      if ("ontouchstart" in window) {
        // We use { passive: false } to ensure preventDefault() works to stop scrolling
        playback.game.window.addEventListener("touchmove", touchmoveCallback, { passive: false });
      }
    }

    // --- 2. Action Listeners (Handle clicking/tapping) ---
    // Player clicks in Normal mode and Autopilot mode.
    if (!playback.autoplay && !playback.relax) {
      // Mouse Clicking
      if (playback.game.allowMouseButton) {
        playback.game.window.addEventListener("mousedown", mousedownCallback);
        playback.game.window.addEventListener("mouseup", mouseupCallback);
      }

      // Keyboard Clicking
      playback.game.window.addEventListener("keydown", keydownCallback);
      playback.game.window.addEventListener("keyup", keyupCallback);

      // Touch Tapping
      if ("ontouchstart" in window) {
        playback.game.window.addEventListener("touchstart", touchstartCallback, { passive: false });
        playback.game.window.addEventListener("touchend", touchendCallback, { passive: false });
      }
    }

    playback.game.cleanupPlayerActions = function () {
      playback.game.window.removeEventListener("mousemove", mousemoveCallback);
      playback.game.window.removeEventListener("mousedown", mousedownCallback);
      playback.game.window.removeEventListener("mouseup", mouseupCallback);
      playback.game.window.removeEventListener("keydown", keydownCallback);
      playback.game.window.removeEventListener("keyup", keyupCallback);
      playback.game.window.removeEventListener("touchmove", touchmoveCallback);
      playback.game.window.removeEventListener(
        "touchstart",
        touchstartCallback
      );
      playback.game.window.removeEventListener("touchend", touchendCallback);
    };
  };

  // https://tc39.github.io/ecma262/#sec-array.prototype.find
  if (!Array.prototype.find) {
    Object.defineProperty(Array.prototype, "find", {
      value: function (predicate) {
        // 1. Let O be ? ToObject(this value).
        if (this == null) {
          throw new TypeError('"this" is null or not defined');
        }

        var o = Object(this);

        // 2. Let len be ? ToLength(? Get(O, "length")).
        var len = o.length >>> 0;

        // 3. If IsCallable(predicate) is false, throw a TypeError exception.
        if (typeof predicate !== "function") {
          throw new TypeError("predicate must be a function");
        }

        // 4. If thisArg was supplied, let T be thisArg; else let T be undefined.
        var thisArg = arguments[1];

        // 5. Let k be 0.
        var k = 0;

        // 6. Repeat, while k < len
        while (k < len) {
          // a. Let Pk be ! ToString(k).
          // b. Let kValue be ? Get(O, Pk).
          // c. Let testResult be ToBoolean(? Call(predicate, T, « kValue, k, O »)).
          // d. If testResult is true, return kValue.
          var kValue = o[k];
          if (predicate.call(thisArg, kValue, k, o)) {
            return kValue;
          }
          // e. Increase k by 1.
          k++;
        }

        // 7. Return undefined.
        return undefined;
      },
      configurable: true,
      writable: true,
    });
  }
try{ window.playerActions = typeof playerActions !== "undefined" ? playerActions : window.playerActions; }catch(e){}


// ===== playback.js =====
/*
*   object layering:
*       assuming number of possible hits doesn't exceed 9998
*
* ES module entry for gameplay. `_`, `PIXI`, `Skin` are globals from the
* classic scripts loaded before the game entry module.
*/
//import Osu from './osu.js';
//import * as PIXI from './lib/pixi.mjs';
//import playerActions from './playerActions.js';
const setPlayerActions = playerActions;
//import SliderMesh from './SliderMesh.js';
//import ScoreOverlay from './overlay/score.js';
//import VolumeMenu from './overlay/volume.js';
//import LoadingMenu from './overlay/loading.js';
//import BreakOverlay from './overlay/break.js';
//import ProgressOverlay from './overlay/progress.js';
//import ErrorMeterOverlay from './overlay/hiterrormeter.js';
//import { resolveGameplayMods, cloneHitForMods } from './mods.js';
        function clamp01(a) {
            return Math.min(1, Math.max(0, a));
        }
        function colorLerp(rgb1, rgb2, t) {
            let r = (1 - t) * ((rgb1 >> 16) / 255) + t * ((rgb2 >> 16) / 255);
            let g = (1 - t) * (((rgb1 >> 8) & 255) / 255) + t * (((rgb2 >> 8) & 255) / 255);
            let b = (1 - t) * ((rgb1 & 255) / 255) + t * ((rgb2 & 255) / 255);
            return Math.round(r * 255) << 16 | Math.round(g * 255) << 8 | Math.round(b * 255);
        }
        function repeatclamp(a) {
            a %= 2;
            return a > 1 ? 2 - a : a;
        }
        function Playback(game, osu, track) {
            var self = this;
            window.playback = this;
            self.game = game;
            self.osu = osu;
            self.track = track;
            self.background = null;
            self.started = false;
            self.upcomingHits = [];
            // Resolve gameplay mods before cloning chart objects.
            // Rate mods advance the song clock (audio position x playback
            // rate), so the decoded chart intentionally remains in song time.
            // Rescaling it as well applies the rate twice and was the source
            // of the old DT/NC drift.
            self.mods = resolveGameplayMods(game);
            self.playbackRate = self.mods.playbackRate;
            self.rateMod = self.mods.rateMod;
            self.modHardrock = self.mods.hardrock;
            self.modEasy = self.mods.easy;
            // Keep summaries/input modes consistent even if persisted settings
            // contain an invalid stale combination.
            game.easy = self.modEasy;
            game.hardrock = self.modHardrock;
            for (const flag of ['doubletime', 'nightcore', 'halftime', 'daycore'])
                game[flag] = self.rateMod === flag;
            self.hits = [];
            _.each(self.track.hitObjects, function (o) {
                self.hits.push(cloneHitForMods(o, self.mods));
            });
            if (!self.hits.length) {
                throw new Error("This difficulty has no playable hit objects.");
            }
            self.timeRate = self.playbackRate;
            game.playbackRate = self.playbackRate;
            game.preservePitch = self.mods.preservePitch;
            self.offset = 0;
            self.currentHitIndex = 0; // index for all hit objects
            self.ended = false;
            // mods
            self.autoplay = self.mods.inputMode === 'autoplay';
            self.autopilot = self.mods.inputMode === 'autopilot';
            self.relax = self.mods.inputMode === 'relax';
            game.autoplay = self.autoplay;
            game.autopilot = self.autopilot;
            game.relax = self.relax;
            self.modhidden = game.hidden;
            self.hideNumbers = game.hideNumbers;
            self.hideGreat = game.hideGreat;
            self.hideFollowPoints = game.hideFollowPoints;

            self.approachScale = 3;
            self.audioReady = false;
            self.endTime = self.hits[self.hits.length - 1].endTime + 1500;
            this.wait = Math.max(0, 1500 - this.hits[0].time);

            self.osu.onready = function () {
                self.loadingMenu.hide();
                self.audioReady = true;
                if (self.onload)
                    self.onload();
                self.start();
            }
            self.load = function () {
                return self.osu.load_mp3(self.track) !== false;
            }

            var gfx = window.gfx = {}; // game field area
            self.gamefield = new PIXI.Container();
            self.calcSize = function () {
                gfx.width = game.window.innerWidth;
                gfx.height = game.window.innerHeight;
                if (gfx.width / 512 > gfx.height / 384)
                    gfx.width = gfx.height / 384 * 512;
                else
                    gfx.height = gfx.width / 512 * 384;
                gfx.width *= 0.8;
                gfx.height *= 0.8;
                gfx.xoffset = (game.window.innerWidth - gfx.width) / 2;
                gfx.yoffset = (game.window.innerHeight - gfx.height) / 2;
                self.gamefield.x = gfx.xoffset;
                self.gamefield.y = gfx.yoffset;
                self.gamefield.scale.set(gfx.width / 512);
            };
            self.calcSize();
            game.mouseX = 512 / 2;
            game.mouseY = 384 / 2;
            self.loadingMenu = new LoadingMenu({ width: game.window.innerWidth, height: game.window.innerHeight }, track);
            self.volumeMenu = new VolumeMenu({ width: game.window.innerWidth, height: game.window.innerHeight });
            self.breakOverlay = new BreakOverlay({ width: game.window.innerWidth, height: game.window.innerHeight });
            self.progressOverlay = new ProgressOverlay({ width: game.window.innerWidth, height: game.window.innerHeight }, this.hits[0].time - 1500, this.hits[this.hits.length - 1].endTime);

            // Skip-intro button for maps with a long lead-in.
            // (Feature request: "skip at start".)
            self.skipButton = null;
            try {
                var skipBtn = document.createElement("div");
                skipBtn.id = "skip-intro-btn";
                skipBtn.innerText = "Skip intro »";
                skipBtn.setAttribute("hidden", "");
                skipBtn.setAttribute("tabindex", "0");
                skipBtn.setAttribute("role", "button");
                skipBtn.setAttribute("aria-label", "Skip intro");
                skipBtn.style.cssText = "position:fixed;right:24px;bottom:72px;z-index:50;padding:10px 18px;background:rgba(20,20,30,.82);color:#fff;border:2px solid #fff;border-radius:12px;font-size:18px;cursor:pointer;user-select:none;";
                skipBtn.onclick = function (e) {
                    try { if (e) e.stopPropagation(); } catch (err) {}
                    if (!self.audioReady || self.game.paused || self.ended) return;
                    var target = self.hits[0].time - 2000;
                    if (target > 0 && self.osu && self.osu.audio && typeof self.osu.audio.skipTo === "function") {
                        self.osu.audio.skipTo(target);
                    }
                    try { skipBtn.setAttribute("hidden", ""); } catch (err) {}
                };
                skipBtn.onkeydown = function (e) {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        skipBtn.onclick(e);
                    }
                };
                document.body.appendChild(skipBtn);
                self.skipButton = skipBtn;
            } catch (e) { /* DOM unavailable? ignore */ }

            window.onresize = function () {
                window.app.renderer.resize(window.innerWidth, window.innerHeight);
                if (self.audioReady) self.pause();
                self.calcSize();
                self.scoreOverlay.resize({ width: window.innerWidth, height: window.innerHeight });
                self.errorMeter.resize({ width: window.innerWidth, height: window.innerHeight });
                self.loadingMenu.resize({ width: window.innerWidth, height: window.innerHeight });
                self.volumeMenu.resize({ width: window.innerWidth, height: window.innerHeight });
                self.breakOverlay.resize({ width: window.innerWidth, height: window.innerHeight });
                self.progressOverlay.resize({ width: window.innerWidth, height: window.innerHeight });

                if (self.background && self.background.texture) {
                    self.background.x = window.innerWidth / 2;
                    self.background.y = window.innerHeight / 2;
                    self.background.scale.set(Math.max(window.innerWidth / self.background.texture.width, window.innerHeight / self.background.texture.height));
                }

                SliderMesh.prototype.resetTransform({
                    dx: 2 * gfx.width / window.innerWidth / 512,
                    ox: -1 + 2 * gfx.xoffset / window.innerWidth,
                    dy: -2 * gfx.height / window.innerHeight / 384,
                    oy: 1 - 2 * gfx.yoffset / window.innerHeight,
                });
            }

            var blurCallback = function (e) {
                if (self.audioReady)
                    self.pause();
            };
            window.addEventListener("blur", blurCallback);

            // deal with difficulties
            this.OD = track.difficulty.OverallDifficulty;
            this.CS = track.difficulty.CircleSize;
            this.AR = track.difficulty.ApproachRate;
            this.HP = track.difficulty.HPDrainRate;
            if (self.modHardrock) {
                this.OD = Math.min(this.OD * 1.4, 10);
                this.CS = Math.min(this.CS * 1.3, 10);
                this.AR = Math.min(this.AR * 1.4, 10);
                this.HP = Math.min(this.HP * 1.4, 10);
            }
            if (self.modEasy) {
                this.OD = this.OD * 0.5;
                this.CS = this.CS * 0.5;
                this.AR = this.AR * 0.5;
                this.HP = this.HP * 0.5;
            }

            let scoreModMultiplier = 1.0;
            if (self.modEasy) scoreModMultiplier *= 0.50;
            if (self.rateMod === 'daycore' || self.rateMod === 'halftime') scoreModMultiplier *= 0.30;
            if (self.modHardrock) scoreModMultiplier *= 1.06;
            if (self.rateMod === 'nightcore' || self.rateMod === 'doubletime') scoreModMultiplier *= 1.12;
            if (game.hidden) scoreModMultiplier *= 1.06;

            self.scoreOverlay = new ScoreOverlay({ width: game.window.innerWidth, height: game.window.innerHeight }, this.HP, scoreModMultiplier);
            self.circleRadius = (109 - 9 * this.CS) / 2; // unit: osu! pixel
            self.hitSpriteScale = self.circleRadius / 60;
            self.MehTime = 200 - 10 * this.OD;
            self.GoodTime = 140 - 8 * this.OD;
            self.GreatTime = 80 - 6 * this.OD;
            self.errorMeter = new ErrorMeterOverlay({ width: game.window.innerWidth, height: game.window.innerHeight }, this.GreatTime, this.GoodTime, this.MehTime);
            self.approachTime = this.AR < 5 ? 1800 - 120 * this.AR : 1950 - 150 * this.AR; // time of sliders/hitcircles and approach circles approaching
            self.approachFadeInTime = Math.min(800, self.approachTime); // duration of approach circles fading in, at beginning of approaching
            for (let i = 0; i < self.hits.length; ++i) {
                let hit = self.hits[i];
                if (self.modhidden && (i > 0 && self.hits[i - 1].type != "spinner")) { // don't hide the first one
                    hit.objectFadeInTime = 0.4 * self.approachTime;
                    hit.objectFadeOutOffset = -0.6 * self.approachTime;
                    hit.circleFadeOutTime = 0.3 * self.approachTime;
                }
                else {
                    hit.enableflash = true;
                    hit.objectFadeInTime = Math.min(400, self.approachTime); // duration of sliders/hitcircles fading in, at beginning of approaching
                    hit.circleFadeOutTime = 100;
                    hit.objectFadeOutOffset = self.MehTime;
                }
            }

            for (let i = 0; i < self.hits.length; ++i) {
                if (self.hits[i].type == "slider") {
                    if (self.modhidden && (i > 0 && self.hits[i - 1].type != "spinner")) {
                        self.hits[i].fadeOutOffset = -0.6 * self.approachTime;
                        self.hits[i].fadeOutDuration = self.hits[i].sliderTimeTotal - self.hits[i].fadeOutOffset;
                    }
                    else {
                        self.hits[i].fadeOutOffset = self.hits[i].sliderTimeTotal;
                        self.hits[i].fadeOutDuration = 300;
                    }
                }
            }

            self.glowFadeOutTime = 350;
            self.glowMaxOpacity = 0.5;
            self.flashFadeInTime = 40;
            self.flashFadeOutTime = 120;
            self.flashMaxOpacity = 0.8;
            self.scoreFadeOutTime = 500;
            self.followZoomInTime = 100;
            self.followFadeOutTime = 100;
            self.ballFadeOutTime = 100;
            self.objectDespawnTime = 1500;
            self.backgroundFadeTime = 800;
            self.spinnerAppearTime = self.approachTime;
            self.spinnerZoomInTime = 300;
            self.spinnerFadeOutTime = 150;

            setPlayerActions(self);


            self.game.paused = false;
            this.pause = function () {
                if (self.game.paused || self.ended) return;
                if (this.osu.audio.pause()) { // pause music success
                    this.game.paused = true;
                    self.stopVideoBG();
                    // Clear held inputs: holding Z/X or mouse through pause
                    // must not keep spinning / hitting while in pause menu.
                    // (Fixes "spin the spinner while in the menu" exploit.)
                    self.game.K1down = false;
                    self.game.K2down = false;
                    self.game.M1down = false;
                    self.game.M2down = false;
                    self.game.down = false;
                    let menu = document.getElementById("pause-menu");
                    menu.removeAttribute("hidden");
                    let btn_continue = document.getElementById("pausebtn-continue");
                    let btn_retry = document.getElementById("pausebtn-retry");
                    let btn_quit = document.getElementById("pausebtn-quit");
                    // Keyboard operability for the (div-based) pause buttons.
                    [btn_continue, btn_retry, btn_quit].forEach(function (b) {
                        if (!b) return;
                        b.setAttribute("tabindex", "0");
                        b.setAttribute("role", "button");
                    });
                    function keyActivates(handler) {
                        return function (e) {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handler();
                            }
                        };
                    }
                    function doContinue() {
                        self.resume();
                        btn_continue.onclick = null;
                        btn_retry.onclick = null;
                        btn_quit.onclick = null;
                        btn_continue.onkeydown = btn_retry.onkeydown = btn_quit.onkeydown = null;
                    }
                    function doRetry() {
                        self.game.paused = false;
                        menu.setAttribute("hidden", "");
                        self.retry();
                    }
                    function doQuit() {
                        self.game.paused = false;
                        menu.setAttribute("hidden", "");
                        self.quit();
                    }
                    btn_continue.onclick = doContinue;
                    btn_retry.onclick = doRetry;
                    btn_quit.onclick = doQuit;
                    btn_continue.onkeydown = keyActivates(doContinue);
                    btn_retry.onkeydown = keyActivates(doRetry);
                    btn_quit.onkeydown = keyActivates(doQuit);
                    try { btn_continue.focus(); } catch (e) { /* ignore */ }
                }
            };
            this.resume = function () {
                if (!self.game.paused) return;
                // Clear held inputs and reset spinner tracking so the
                // mouse angle held during pause doesn't cause a huge jump.
                self.game.K1down = false;
                self.game.K2down = false;
                self.game.M1down = false;
                self.game.M2down = false;
                self.game.down = false;
                try {
                    var t = self.osu.audio.getPosition() * 1000;
                    for (var i = 0; i < self.upcomingHits.length; ++i) {
                        var h = self.upcomingHits[i];
                        if (h && h.type === "spinner" && t >= h.time && t <= h.endTime) {
                            h.clicked = false;
                        }
                    }
                } catch (e) { /* ignore */ }
                this.osu.audio.play();
                this.game.paused = false;
                document.getElementById("pause-menu").setAttribute("hidden", "");
                self.syncVideoBG(true);
            };

            // adjust volume
            var wheelCallback;
            if (game.allowMouseScroll) {
                wheelCallback = function (e) {
                    self.game.masterVolume -= e.deltaY * 0.002;
                    if (self.game.masterVolume < 0) {
                        self.game.masterVolume = 0;
                    }
                    if (self.game.masterVolume > 1) {
                        self.game.masterVolume = 1;
                    }
                    self.osu.audio.gain.gain.value = self.game.musicVolume * self.game.masterVolume;
                    self.volumeMenu.setVolume(self.game.masterVolume * 100);
                };
                window.addEventListener('wheel', wheelCallback);
            }

            var pauseKeyCallback = function (e) {
                // press esc to pause
                if ((e.keyCode === game.ESCkeycode || e.keyCode == game.ESC2keycode) && !self.game.paused) {
                    self.pause();
                    self.pausing = true; // to prevent resuming at end of first key press
                }
            };
            var resumeKeyCallback = function (e) {
                // press and release esc to pause
                if ((e.keyCode === game.ESCkeycode || e.keyCode == game.ESC2keycode) && self.game.paused) {
                    if (self.pausing)
                        self.pausing = false;
                    else
                        self.resume();
                }
            }
            window.addEventListener("keydown", pauseKeyCallback);
            window.addEventListener("keyup", resumeKeyCallback);


            this.fadeOutEasing = function (t) { // [0..1] -> [1..0]
                if (t <= 0) return 1;
                if (t > 1) return 0;
                return 1 - Math.sin(t * Math.PI / 2);
            }


            function judgementText(points) {
                switch (points) {
                    case 0: return "miss";
                    case 50: return "meh";
                    case 100: return "good";
                    case 300: return "great";
                    default: throw "no such judgement";
                }
            }
            function judgementColor(points) {
                switch (points) {
                    case 0: return 0xed1121;
                    case 50: return 0xffcc22;
                    case 100: return 0x88b300;
                    case 300: return 0x66ccff;
                    default: throw "no such judgement";
                }
            }

            this.createJudgement = function (x, y, depth, finalTime) {
                let judge = new PIXI.BitmapText({ text: '', style: { fontFamily: 'Venera', fontSize: 20 } });
                judge.anchor.set(0.5);
                judge.scale.set(0.85 * this.hitSpriteScale, 1 * this.hitSpriteScale);
                judge.visible = false;
                judge.basex = judge.x = x;
                judge.basey = judge.y = y;
                judge.depth = depth;
                judge.points = -1;
                judge.finalTime = finalTime;
                judge.defaultScore = 0;
                return judge;
            }

            this.invokeJudgement = function (judge, points, time) {
                judge.visible = true;
                judge.points = points;
                judge.t0 = time;
                if (!this.hideGreat || points != 300)
                    judge.text = judgementText(points);
                judge.tint = judgementColor(points);
                this.updateJudgement(judge, time);
            }

            this.updateJudgement = function (judge, time) // set transform of judgement text
            {
                if (judge.points < 0 && time >= judge.finalTime) // miss
                {
                    this.scoreOverlay.hit(judge.defaultScore, 300, time);
                    this.invokeJudgement(judge, judge.defaultScore, time);
                    return;
                }
                if (!judge.visible) return;

                let t = time - judge.t0;

                if (judge.points == 0) // miss
                {
                    if (t > 800) {
                        judge.visible = false;
                        return;
                    }
                    judge.alpha = (t < 100) ? t / 100 : (t < 600) ? 1 : 1 - (t - 600) / 200;
                    judge.y = judge.basey + 100 * Math.pow(t / 800, 5) * this.hitSpriteScale;
                    judge.rotation = 0.7 * Math.pow(t / 800, 5);
                }
                else // meh, good, great
                {
                    if (t > 500) {
                        judge.visible = false;
                        return;
                    }
                    judge.alpha = (t < 100) ? t / 100 : 1 - (t - 100) / 400;
                    judge.letterSpacing = 70 * (Math.pow(t / 1800 - 1, 5) + 1);
                }
            }

            this.createBackground = function () {

                // Load background if possible (v8: one async path; the
                // promise resolves once the texture is ready to build)
                function loadBackground(uri) {
                    PIXI.Assets.load(uri)
                        .then(texture => buildBackground(texture))
                        .catch(err => {
                            console.error("Error loading background:", err);
                            if (uri !== "skin/defaultbg.jpg") {
                                loadBackground("skin/defaultbg.jpg"); // fallback
                            }
                        });
                }

                function buildBackground(texture) {
                    console.log("Texture:", texture.width, texture.height);
                    if (!texture || !(texture.width > 0) || !(texture.height > 0)) {
                        console.error("Error: Loaded texture is invalid", texture);
                        return;
                    }
                    // Create the background sprite directly from the texture.
                    let sprite = new PIXI.Sprite(texture);
                    // Optionally apply blur if enabled
                    if (self.game.backgroundBlurRate > 0.0001) {
                        sprite.filters = [new PIXI.BlurFilter({ strength: self.game.backgroundBlurRate * 100 })];
                    }
                    // Use the sprite directly as the background, unless a
                    // video layer already took over (it may have become
                    // active while this texture was loading).
                    if (self.bgVideo) {
                        try { sprite.destroy(); } catch (e) { /* ignore */ }
                        return;
                    }
                    self.background = sprite;
                    self.background.anchor.set(0.5);
                    self.background.x = window.innerWidth / 2;
                    self.background.y = window.innerHeight / 2;
                    // Scale the background to cover the viewport.
                    self.background.scale.set(
                        Math.max(window.innerWidth / texture.width, window.innerHeight / texture.height)
                    );
                    self.game.stage.addChildAt(self.background, 0);
                }
                if (self.track.events.length != 0) {
                    var file = self.track.events[0][2];
                    if (track.events[0][0] === "Video") {
                        file = self.track.events[1][2];
                    }
                    file = file.substr(1, file.length - 2);
                    var entry = osu.zip.getChildByName(file);
                    if (entry) {
                        entry.getBlob("image/jpeg", function (blob) {
                            const reader = new FileReader();
                            reader.onload = function(e) {
                                // Now e.target.result is a data URL
                                loadBackground(e.target.result);
                            }
                            reader.readAsDataURL(blob);
                        });
                    } else {
                        loadBackground("skin/defaultbg.jpg");
                    }
                } else {
                    loadBackground("skin/defaultbg.jpg");
                }
            };
            self.createBackground();

            // Optional background video (off by default; needs a download
            // that includes the video file). Synced to the audio clock.
            // Containers browsers cannot play (most old maps ship .avi)
            // are skipped with an explanation instead of a black box.
            this.setupVideoBG = function () {
                self.bgVideo = null;
                self._videoTimer = null;
                if (!self.game.backgroundVideo) return;
                if (!self.track.video || !self.track.video.filename) return;
                if (!self.osu || typeof self.osu.getVideoFile !== "function") return;
                const ext = (function () {
                    const n = String(self.track.video.filename).toLowerCase();
                    const i = n.lastIndexOf(".");
                    return i === -1 ? "" : n.substr(i);
                })();
                const PLAYABLE = [".mp4", ".m4v", ".mov", ".webm", ".ogv", ".ogg"];
                if (PLAYABLE.indexOf(ext) === -1) {
                    console.info("background video skipped: " + ext + " is not browser-playable");
                    if (typeof showErrorToast === "function") {
                        showErrorToast("This map's video (" + ext + ") can't play in browsers. Only mp4/webm/ogv/mov work.");
                    }
                    return;
                }
                const my = self;
                try {
                    self.osu.getVideoFile(self.track, function (blob) {
                        if (!blob) {
                            // enabled but the osz has no video: it was
                            // downloaded stripped (default) or from a mirror
                            // without video. Tell the user how to fix it.
                            console.info("background video missing from download");
                            if (typeof showErrorToast === "function") {
                                showErrorToast("Background video is on, but this download has no video file. Re-pick the map with Background videos enabled (needs the Mino/NeriNyan mirror).");
                            }
                            return;
                        }
                        if (my.ended) return; // game already over/quitted
                        // Render as a Pixi texture, not a DOM overlay: the
                        // canvas clears opaque every frame, so a DOM video
                        // underneath can never be seen reliably.
                        try {
                            const url = URL.createObjectURL(blob);
                            const el = document.createElement("video");
                            el.muted = true;
                            el.playsInline = true;
                            el.playbackRate = self.playbackRate;
                            el.preload = "auto";
                            el.src = url;
                            const cleanup = function () {
                                try { el.pause(); } catch (e) {}
                                try { URL.revokeObjectURL(url); } catch (e) {}
                            };
                            el.addEventListener("error", function () {
                                console.error("background video element error");
                                if (typeof showErrorToast === "function") {
                                    showErrorToast("Background video failed to play (unsupported codec?).");
                                }
                                cleanup();
                            });
                            const build = function () {
                                if (my.ended) { cleanup(); return; }
                                try {
                                    const tex = PIXI.Texture.from(el);
                                    const sprite = new PIXI.Sprite(tex);
                                    sprite.anchor.set(0.5);
                                    sprite.x = window.innerWidth / 2;
                                    sprite.y = window.innerHeight / 2;
                                    const sw = tex.width || window.innerWidth;
                                    const sh = tex.height || window.innerHeight;
                                    sprite.scale.set(Math.max(window.innerWidth / sw, window.innerHeight / sh));
                                    // swap the cover for the video (whichever
                                    // finished loading first wins; the other
                                    // path sees bgVideo and stands down)
                                    if (my.background) {
                                        try { my.game.stage.removeChild(my.background); } catch (e) {}
                                        try { my.background.destroy(); } catch (e) {}
                                    }
                                    my.background = sprite;
                                    my.game.stage.addChildAt(my.background, 0);
                                    my.bgVideo = {
                                        el: el,
                                        url: url,
                                        // Audio position and video currentTime
                                        // both use the unscaled song timeline.
                                        offset: self.track.video.offset || 0,
                                    };
                                    my.syncVideoBG(true);
                                } catch (e) {
                                    console.error("video setup failed", e);
                                    cleanup();
                                }
                            };
                            try {
                                const pr = el.play();
                                if (pr && pr.catch) pr.catch(function () { /* autoplay policy */ });
                            } catch (e) { /* ignore */ }
                            if (el.readyState >= 2) {
                                build();
                            } else {
                                el.addEventListener("canplay", function h() {
                                    try { el.removeEventListener("canplay", h); } catch (e) {}
                                    build();
                                });
                            }
                        } catch (e) { console.error("video setup failed", e); }
                    });
                } catch (e) { console.error("video setup failed", e); }
            };
            // currentTime target (seconds) for the audio position, or null
            // while the video section hasn't started yet.
            this.videoTimeFor = function (audioMs) {
                if (!self.bgVideo) return null;
                const want = (audioMs - self.bgVideo.offset) / 1000;
                return want < 0 ? null : want;
            };
            this.syncVideoBG = function (force) {
                const v = self.bgVideo;
                if (!v || !v.el) return;
                if (!self.audioReady || self.game.paused || self.ended) return;
                let want = null;
                try { want = self.videoTimeFor(self.osu.audio.getPosition() * 1000); }
                catch (e) { return; }
                try {
                    if (want === null) {
                        if (!v.el.paused) v.el.pause();
                        return;
                    }
                    if (v.el.paused || force) {
                        try { v.el.currentTime = want; } catch (e) { /* ignore */ }
                        const pr = v.el.play();
                        if (pr && pr.catch) pr.catch(function () { /* autoplay policy */ });
                    } else if (Math.abs(v.el.currentTime - want) > 0.08) {
                        try { v.el.currentTime = want; } catch (e) { /* ignore */ }
                    }
                } catch (e) { /* ignore */ }
            };
            this.stopVideoBG = function () {
                try { if (self._videoTimer) clearTimeout(self._videoTimer); } catch (e) {}
                self._videoTimer = null;
                const v = self.bgVideo;
                if (!v || !v.el) return;
                try { v.el.pause(); } catch (e) {}
            };
            this.destroyVideoBG = function () {
                self.stopVideoBG();
                const v = self.bgVideo;
                self.bgVideo = null;
                if (!v) return;
                try { if (v.url) URL.revokeObjectURL(v.url); } catch (e) {}
                try {
                    if (v.el) {
                        v.el.removeAttribute("src");
                        if (v.el.parentNode) v.el.parentNode.removeChild(v.el);
                    }
                } catch (e) {}
            };
            self.setupVideoBG();

            // load combo colors
            function convertcolor(color) {
                return ((+color[0]) << 16) | ((+color[1]) << 8) | ((+color[2]) << 0);
            }
            var combos = [];
            for (var i = 0; i < track.colors.length; i++) {
                combos.push(convertcolor(track.colors[i]));
            }
            var SliderTrackOverride;
            var SliderBorder;
            // leave them undefined if they're undefined in the beatmap
            if (track.colors.SliderTrackOverride)
                SliderTrackOverride = convertcolor(track.colors.SliderTrackOverride);
            if (track.colors.SliderBorder)
                SliderBorder = convertcolor(track.colors.SliderBorder);

            self.game.stage.addChild(this.gamefield);
            self.game.stage.addChild(this.scoreOverlay);
            self.game.stage.addChild(this.errorMeter);
            self.game.stage.addChild(this.progressOverlay);
            self.game.stage.addChild(this.breakOverlay);
            self.game.stage.addChild(this.volumeMenu);
            self.game.stage.addChild(this.loadingMenu);

            // creating hit objects
            this.createHitCircle = function (hit) {

                function newHitSprite(spritename, depth, scalemul = 1, anchorx = 0.5, anchory = 0.5) {
                    let sprite = new PIXI.Sprite(Skin[spritename]);
                    sprite.initialscale = self.hitSpriteScale * scalemul;
                    sprite.scale.x = sprite.scale.y = sprite.initialscale;
                    sprite.anchor.x = anchorx;
                    sprite.anchor.y = anchory;
                    sprite.x = hit.x;
                    sprite.y = hit.y;
                    sprite.depth = depth;
                    sprite.alpha = 0;
                    hit.objects.push(sprite);
                    return sprite;
                }
                let index = hit.index + 1;
                let basedep = 4.9999 - 0.0001 * hit.hitIndex;

                hit.base = newHitSprite("disc.png", basedep, 0.5);
                hit.base.tint = combos[hit.combo % combos.length];

                hit.circle = newHitSprite("hitcircleoverlay.png", basedep, 0.5);
                hit.glow = newHitSprite("ring-glow.png", basedep + 2, 0.46);
                hit.glow.tint = combos[hit.combo % combos.length];
                hit.glow.blendMode = 'add';
                hit.burst = newHitSprite("hitburst.png", 8.00005 + 0.0001 * hit.hitIndex);
                hit.burst.visible = false;

                hit.approach = newHitSprite("approachcircle.png", 8 + 0.0001 * hit.hitIndex);
                hit.approach.tint = combos[hit.combo % combos.length];

                hit.judgements.push(this.createJudgement(hit.x, hit.y, 10, hit.time + this.MehTime));

                // create combo number
                hit.numbers = [];
                if (index <= 9) {
                    hit.numbers.push(newHitSprite("score-" + index + ".png", basedep, 0.4, 0.5, 0.47));
                } else if (index <= 99) {
                    hit.numbers.push(newHitSprite("score-" + (index % 10) + ".png", basedep, 0.35, 0, 0.47));
                    hit.numbers.push(newHitSprite("score-" + ((index - (index % 10)) / 10) + ".png", basedep, 0.35, 1, 0.47));
		} else if (index <= 999) {
                    hit.numbers.push(newHitSprite("score-" + (index % 10) + ".png", basedep, 0.3, -0.5, 0.47));
	            hit.numbers.push(newHitSprite("score-" + (((index % 100) - (index % 10)) / 10) + ".png", basedep, 0.3, 0.5, 0.47));
	            hit.numbers.push(newHitSprite("score-" + ((index - (index % 100)) / 100) + ".png", basedep, 0.3, 1.5, 0.47));
                }
                // Note: combos > 999 hits are unsupported
            }

            this.createSlider = function (hit) {
                hit.lastrep = 0; // for current-repeat counting
                hit.nexttick = 0; // for tick hit counting

                // create slider body
                // manually set transform osupixel -> gl coordinate

                var body = hit.body = new SliderMesh(hit.curve, this.circleRadius, hit.combo % combos.length);
                body.alpha = 0;
                body.depth = 4.9999 - 0.0001 * hit.hitIndex;
                hit.objects.push(body);

                function newSprite(spritename, x, y, scalemul = 1, reverseArr) {
                    let sprite = new PIXI.Sprite(Skin[spritename]);
                    sprite.scale.set(self.hitSpriteScale * scalemul);
                    sprite.anchor.set(0.5);
                    sprite.x = x;
                    sprite.y = y;
                    sprite.depth = (reverseArr ? 9.9999 : 4.9999) - 0.0001 * hit.hitIndex;
                    sprite.alpha = 0;
                    hit.objects.push(sprite);
                    return sprite;
                }

                // add slider ticks
                hit.ticks = [];
                let tickDuration = hit.timing.trueMillisecondsPerBeat / this.track.difficulty.SliderTickRate;
                let nticks = Math.floor(hit.sliderTimeTotal / tickDuration) + 1;
                for (let i = 0; i < nticks; ++i) {
                    let t = hit.time + i * tickDuration;
                    // Question: are ticks offset to the slider start or its timing point?
                    let pos = repeatclamp(i * tickDuration / hit.sliderTime);
                    if (Math.min(pos, 1 - pos) * hit.sliderTime <= 10) // omit ticks near slider end (within 10ms)
                        continue;
                    let at = hit.curve.pointAt(pos);
                    hit.ticks.push(newSprite("sliderscorepoint.png", at.x, at.y));
                    hit.ticks[hit.ticks.length - 1].appeartime = t - 2 * tickDuration;
                    hit.ticks[hit.ticks.length - 1].time = t;
                    hit.ticks[hit.ticks.length - 1].result = false;
                }

                // add reverse symbol
                if (hit.repeat > 1) {
                    // curve points are of about-same distance, so these 2 points should be different
                    let p = hit.curve.curve[hit.curve.curve.length - 1];
                    let p2 = hit.curve.curve[hit.curve.curve.length - 2];
                    hit.reverse = newSprite("reversearrow.png", p.x, p.y, 0.36, true);
                    hit.reverse.rotation = Math.atan2(p2.y - p.y, p2.x - p.x);
                }
                if (hit.repeat > 2) {
                    // curve points are of about-same distance, so these 2 points should be different
                    let p = hit.curve.curve[0];
                    let p2 = hit.curve.curve[1];
                    hit.reverse_b = newSprite("reversearrow.png", p.x, p.y, 0.36, true);
                    hit.reverse_b.rotation = Math.atan2(p2.y - p.y, p2.x - p.x);
                    hit.reverse_b.visible = false; // Only visible when it's the next end to hit
                }

                // Add follow circle (above slider body)
                hit.follow = newSprite("sliderfollowcircle.png", hit.x, hit.y);
                hit.follow.visible = false;
                hit.follow.blendMode = 'add';
                hit.followSize = 1; // [1,2] current follow circle size relative to hitcircle

                // Add slider ball (above follow circle)
                hit.ball = newSprite("sliderb.png", hit.x, hit.y, 0.5);
                hit.ball.visible = false;

                // A slider contains a complete hit circle at its start, so we just make use of this
                self.createHitCircle(hit);

                // add judgement objects at edge
                let endPoint = hit.curve.curve[hit.curve.curve.length - 1];
                for (let i = 1; i <= hit.repeat; ++i) {
                    let x = (i % 2 == 1) ? endPoint.x : hit.x;
                    let y = (i % 2 == 1) ? endPoint.y : hit.y;
                    hit.judgements.push(this.createJudgement(x, y, 4, hit.time + i * hit.sliderTime));
                }
            }

            this.createSpinner = function (hit) {
                hit.approachTime = self.spinnerAppearTime + self.spinnerZoomInTime;
                hit.x = 512 / 2;
                hit.y = 384 / 2;
                // absolute position
                hit.rotation = 0;
                hit.rotationProgress = 0;
                hit.clicked = false;
                let spinRequiredPerSec = this.OD < 5 ? 3 + 0.4 * this.OD : 2.5 + 0.5 * this.OD;
                spinRequiredPerSec *= 0.7; // make it easier
                hit.rotationRequired = 2 * Math.PI * spinRequiredPerSec * (hit.endTime - hit.time) / 1000;

                function newsprite(spritename) {
                    var sprite = new PIXI.Sprite(Skin[spritename]);
                    sprite.anchor.set(0.5);
                    sprite.x = hit.x;
                    sprite.y = hit.y;
                    sprite.depth = 4.9999 - 0.0001 * (hit.hitIndex || 1);
                    sprite.alpha = 0;
                    hit.objects.push(sprite);
                    return sprite;
                }
                hit.base = newsprite("spinnerbase.png");
                hit.progress = newsprite("spinnerprogress.png");
                hit.top = newsprite("spinnertop.png");
                if (this.modhidden) {
                    hit.progress.visible = false;
                    hit.base.visible = false;
                }

                hit.judgements.push(this.createJudgement(hit.x, hit.y, 4, hit.endTime + 233));
            }

            // create a follow point connection between two hit objects & store it in the latter object
            // this should be called after these hit objects be initialized, but before they're added to the stage
            this.createFollowPoint = function (hitBefore, hit) {
                var x1 = hitBefore.x;
                var y1 = hitBefore.y;
                var t1 = hitBefore.time;
                if (hitBefore.type == "slider") {
                    t1 += hitBefore.sliderTimeTotal;
                    if (hitBefore.repeat % 2 == 1) {
                        x1 = hitBefore.curve.curve[hitBefore.curve.curve.length - 1].x;
                        y1 = hitBefore.curve.curve[hitBefore.curve.curve.length - 1].y;
                    }
                }
                var container = new PIXI.Container();
                container.depth = 3;
                container.x1 = x1;
                container.y1 = y1;
                container.t1 = t1;
                container.dx = hit.x - x1;
                container.dy = hit.y - y1;
                container.dt = hit.time - t1;
                container.preempt = this.approachTime;
                container.hit = hit;
                hit.objects.push(container);
                hit.followPoints = container;

                const spacing = this.circleRadius * 0.7;
                const rotation = Math.atan2(container.dy, container.dx);
                const distance = Math.hypot(container.dx, container.dy);
                for (let d = spacing * 2; d < distance - 1.5 * spacing; d += spacing) {
                    let p = new PIXI.Sprite(Skin["followpoint.png"]);
                    p.scale.set(this.hitSpriteScale * 0.3);
                    p.x = x1 + container.dx * d / distance;
                    p.y = y1 + container.dy * d / distance;
                    p.blendMode = 'add';
                    p.rotation = rotation;
                    p.anchor.set(0.5);
                    p.alpha = 0;
                    p.fraction = d / distance; // store for convenience
                    container.addChild(p);
                }
            }

            this.populateHit = function (hit) {
                // Creates PIXI objects for a given hit
                this.currentHitIndex += 1;
                hit.hitIndex = this.currentHitIndex;
                hit.objects = [];
                hit.judgements = [];
                hit.score = -1;
                switch (hit.type) {
                    case "circle":
                        self.createHitCircle(hit);
                        break;
                    case "slider":
                        self.createSlider(hit);
                        break;
                    case "spinner":
                        self.createSpinner(hit);
                        break;
                }
            }

            this.updateCursorPredictVisualizer = function () {
                if (!this.predictVisualizer && game.mouse) {
                    // create visualizer
                    let o = this.predictVisualizer = new PIXI.Sprite(Skin["sliderb.png"]);
                    o.anchor.set(0.5);
                    o.tint = 0x00ff00;
                    this.gamefield.addChild(o);
                }
                if (this.predictVisualizer) {
                    let res = game.mouse(new Date().getTime()); // prediction result
                    this.predictVisualizer.x = res.x;
                    this.predictVisualizer.y = res.y;
                    this.predictVisualizer.scale.set(res.r / 120);
                    this.predictVisualizer.bringToFront();
                }
            }

            SliderMesh.prototype.initialize(combos, this.circleRadius, {
                dx: 2 * gfx.width / window.innerWidth / 512,
                ox: -1 + 2 * gfx.xoffset / window.innerWidth,
                dy: -2 * gfx.height / window.innerHeight / 384,
                oy: 1 - 2 * gfx.yoffset / window.innerHeight,
            }, SliderTrackOverride, SliderBorder); // prepare sliders
            for (let i = 0; i < this.hits.length; i++) {
                this.populateHit(this.hits[i]); // Prepare sprites and such
            }
            if (this.modhidden) {
                for (let i = 0; i < this.hits.length; i++) {
                    if (this.hits[i].approach && (i > 0 && this.hits[i - 1].type != "spinner"))
                        this.hits[i].approach.visible = false;
                }
            }
            if (this.hideNumbers) {
                for (let i = 0; i < this.hits.length; i++) {
                    if (this.hits[i].numbers) {
                        for (let j = 0; j < this.hits[i].numbers.length; ++j)
                            this.hits[i].numbers[j].visible = false;
                    }
                }
            }
            for (let i = 0; i < this.hits.length - 1; i++) {
                if (this.hits[i].type != "spinner" && this.hits[i + 1].type != "spinner" && this.hits[i + 1].combo == this.hits[i].combo)
                    this.createFollowPoint(this.hits[i], this.hits[i + 1]);
            }
            if (this.hideFollowPoints) {
                for (let i = 0; i < this.hits.length; i++) {
                    if (this.hits[i].followPoints) {
                        this.hits[i].followPoints.visible = false;
                    }
                }
            }

            // hit result handling
            // use separate timing for hitsounds, since volume may change inside a slider or spinner
            // note: time is expected time of object hit, not real time
            this.curtimingid = 0;
            function playRateAdjustedSample(sample) {
                if (!sample) return;
                sample.playbackRate = self.playbackRate;
                sample.play();
            }
            this.playTicksound = function playTicksound(hit, time) {
                while (this.curtimingid + 1 < this.track.timingPoints.length && this.track.timingPoints[this.curtimingid + 1].offset <= time)
                    this.curtimingid++;
                while (this.curtimingid > 0 && this.track.timingPoints[this.curtimingid].offset > time)
                    this.curtimingid--;
                let timing = this.track.timingPoints[this.curtimingid] || {};
                let volume = self.game.masterVolume * self.game.effectVolume * (((hit.hitSample && hit.hitSample.volume) || timing.volume || 0)) / 100;
                if (!isFinite(volume)) volume = 0;
                volume = Math.max(0, Math.min(1, volume));
                let defaultSet = timing.sampleSet || self.game.sampleSet;
                const snd = self.game.sample && self.game.sample[defaultSet] && self.game.sample[defaultSet].slidertick;
                if (!snd) return;
                snd.volume = volume;
                playRateAdjustedSample(snd);
            };
            this.playHitsound = function playHitsound(hit, id, time) {
                while (this.curtimingid + 1 < this.track.timingPoints.length && this.track.timingPoints[this.curtimingid + 1].offset <= time)
                    this.curtimingid++;
                while (this.curtimingid > 0 && this.track.timingPoints[this.curtimingid].offset > time)
                    this.curtimingid--;
                let timing = this.track.timingPoints[this.curtimingid] || {};
                let volume = self.game.masterVolume * self.game.effectVolume * (((hit.hitSample && hit.hitSample.volume) || timing.volume || 0)) / 100;
                if (!isFinite(volume)) volume = 0;
                volume = Math.max(0, Math.min(1, volume));
                let defaultSet = timing.sampleSet || self.game.sampleSet;
                function playHit(bitmask, normalSet, additionSet) {
                    // The normal sound is always played
                    const n = self.game.sample && self.game.sample[normalSet] && self.game.sample[normalSet].hitnormal;
                    if (n) { n.volume = volume; playRateAdjustedSample(n); }
                    if (bitmask & 2) {
                        const w = self.game.sample && self.game.sample[additionSet] && self.game.sample[additionSet].hitwhistle;
                        if (w) { w.volume = volume; playRateAdjustedSample(w); }
                    }
                    if (bitmask & 4) {
                        const f = self.game.sample && self.game.sample[additionSet] && self.game.sample[additionSet].hitfinish;
                        if (f) { f.volume = volume; playRateAdjustedSample(f); }
                    }
                    if (bitmask & 8) {
                        const c = self.game.sample && self.game.sample[additionSet] && self.game.sample[additionSet].hitclap;
                        if (c) { c.volume = volume; playRateAdjustedSample(c); }
                    }
                }
                if (hit.type == 'circle' || hit.type == 'spinner') {
                    let toplay = hit.hitSound;
                    let normalSet = hit.hitSample.normalSet || defaultSet;
                    let additionSet = hit.hitSample.additionSet || normalSet;
                    playHit(toplay, normalSet, additionSet);
                }
                if (hit.type == 'slider') {
                    let toplay = hit.edgeHitsounds[id];
                    let normalSet = hit.edgeSets[id].normalSet || defaultSet;
                    let additionSet = hit.edgeSets[id].additionSet || normalSet;
                    playHit(toplay, normalSet, additionSet);
                }
            };

            this.hitSuccess = function hitSuccess(hit, points, time) {
                this.scoreOverlay.hit(points, 300, time);
                if (points > 0) {
                    if (hit.type == "spinner")
                        self.playHitsound(hit, 0, hit.endTime); // hit happen at end of spinner
                    else {
                        self.playHitsound(hit, 0, hit.time);
                        self.errorMeter.hit(time - hit.time, time);
                    }
                    if (hit.type == "slider") {
                        // special rule: only missing slider end will not result in a miss
                        hit.judgements[hit.judgements.length - 1].defaultScore = 50;
                    }
                }
                hit.score = points;
                hit.clickTime = time;
                self.invokeJudgement(hit.judgements[0], points, time);
            };

            // hit object updating
            var futuremost = 0, current = 0;
            if (self.hits.length > 0) {
                // gameplay clock advances at the audio playback rate
                futuremost = self.hits[0].time;
            }
            var waitinghitid = 0; // the first object that's not ended
            this.updateUpcoming = function (time) {
                while (waitinghitid < self.hits.length && self.hits[waitinghitid].endTime < time)
                    waitinghitid++;
                function findindex(i) { // returning smallest j satisfying (self.gamefield.children[j].depth || 0)>=i
                    let l = 0, r = self.gamefield.children.length;
                    while (l + 1 < r) {
                        let m = Math.floor((l + r) / 2) - 1;
                        if ((self.gamefield.children[m].depth || 0) < i)
                            l = m + 1;
                        else
                            r = m + 1;
                    }
                    return l;
                }
                // Cache hit objects in the next 3 seconds
                while (current < self.hits.length && futuremost < time + 3000) {
                    var hit = self.hits[current++];
                    for (let i = hit.judgements.length - 1; i >= 0; i--) {
                        self.gamefield.addChildAt(hit.judgements[i], findindex(hit.judgements[i].depth || 0.0001));
                    }
                    for (let i = hit.objects.length - 1; i >= 0; i--) {
                        self.gamefield.addChildAt(hit.objects[i], findindex(hit.objects[i].depth || 0.0001));
                    }
                    self.upcomingHits.push(hit);
                    if (hit.time > futuremost) {
                        futuremost = hit.time;
                    }
                }
                for (var i = 0; i < self.upcomingHits.length; i++) {
                    var hit = self.upcomingHits[i];
                    var diff = hit.time - time;
                    var despawn = -this.objectDespawnTime;
                    if (hit.type === "slider") {
                        despawn -= hit.sliderTimeTotal;
                    }
                    if (hit.type === "spinner") {
                        despawn -= hit.endTime - hit.time;
                    }
                    if (diff < despawn) {
                        self.upcomingHits.splice(i, 1);
                        i--;
                        _.each(hit.objects, function (o) { self.gamefield.removeChild(o); o.destroy(); });
                        _.each(hit.judgements, function (o) { self.gamefield.removeChild(o); o.destroy(); });
                        hit.destroyed = true;
                    }
                }
            }

            // this should be called on a follow point connection every frame when it's valid
            this.updateFollowPoints = function (f, time) {
                for (let i = 0; i < f.children.length; ++i) {
                    let o = f.children[i];
                    let startx = f.x1 + (o.fraction - 0.1) * f.dx;
                    let starty = f.y1 + (o.fraction - 0.1) * f.dy;
                    let endx = f.x1 + o.fraction * f.dx;
                    let endy = f.y1 + o.fraction * f.dy;
                    let fadeOutTime = f.t1 + o.fraction * f.dt;
                    let fadeInTime = fadeOutTime - f.preempt;
                    let relpos = clamp01((time - fadeInTime) / f.hit.objectFadeInTime);
                    relpos *= 2 - relpos; // ease out
                    o.x = startx + (endx - startx) * relpos;
                    o.y = starty + (endy - starty) * relpos;
                    o.alpha = 0.5 * ((time < fadeOutTime) ? clamp01((time - fadeInTime) / f.hit.objectFadeInTime) : 1 - clamp01((time - fadeOutTime) / f.hit.objectFadeInTime));
                }
            }

            this.updateHitCircle = function (hit, time) {
                if (hit.followPoints)
                    this.updateFollowPoints(hit.followPoints, time);
                let diff = hit.time - time; // milliseconds before time of circle
                // update approach circle
                let approachFullAppear = this.approachTime - this.approachFadeInTime; // duration of opaque approach circle when approaching
                if (diff <= this.approachTime && diff > 0) { // approaching
                    let scalemul = diff / this.approachTime * this.approachScale + 1;
                    hit.approach.scale.set(0.5 * this.hitSpriteScale * scalemul);
                } else {
                    hit.approach.scale.set(0.5 * this.hitSpriteScale);
                }
                if (diff <= this.approachTime && diff > approachFullAppear) { // approach circle fading in
                    hit.approach.alpha = (this.approachTime - diff) / this.approachFadeInTime;
                }
                else if (diff <= approachFullAppear && hit.score < 0) { // approach circle opaque, just shrinking
                    hit.approach.alpha = 1;
                }
                // calculate opacity of circle
                let noteFullAppear = this.approachTime - hit.objectFadeInTime; // duration of opaque hit circle when approaching

                function setcircleAlpha(alpha) {
                    hit.base.alpha = alpha;
                    hit.circle.alpha = alpha;
                    for (let i = 0; i < hit.numbers.length; ++i)
                        hit.numbers[i].alpha = alpha;
                    hit.glow.alpha = alpha * self.glowMaxOpacity;
                }
                if (diff <= this.approachTime && diff > noteFullAppear) { // fading in
                    let alpha = (this.approachTime - diff) / hit.objectFadeInTime;
                    setcircleAlpha(alpha);
                }
                else if (diff <= noteFullAppear) {
                    if (-diff > hit.objectFadeOutOffset) { // fading out
                        let timeAfter = -diff - hit.objectFadeOutOffset;
                        setcircleAlpha(clamp01(1 - timeAfter / hit.circleFadeOutTime));
                        hit.approach.alpha = clamp01(1 - timeAfter / 50);
                    }
                    else {
                        setcircleAlpha(1);
                    }
                }
                // flash out if clicked
                if (hit.score > 0 && hit.enableflash) {
                    hit.burst.visible = true;
                    let timeAfter = time - hit.clickTime;
                    let t = timeAfter / this.glowFadeOutTime;
                    let newscale = 1 + 0.5 * t * (2 - t);
                    hit.burst.scale.set(newscale * hit.burst.initialscale);
                    hit.glow.scale.set(newscale * hit.glow.initialscale);
                    hit.burst.alpha = this.flashMaxOpacity * clamp01((timeAfter < this.flashFadeInTime) ? (timeAfter / this.flashFadeInTime) : (1 - (timeAfter - this.flashFadeInTime) / this.flashFadeOutTime));
                    hit.glow.alpha = clamp01(1 - timeAfter / this.glowFadeOutTime) * this.glowMaxOpacity;

                    if (hit.base.visible) {
                        if (timeAfter < this.flashFadeInTime) {
                            hit.base.scale.set(newscale * hit.base.initialscale);
                            hit.circle.scale.set(newscale * hit.circle.initialscale);
                            for (let i = 0; i < hit.numbers.length; ++i)
                                hit.numbers[i].scale.set(newscale * hit.numbers[i].initialscale);
                        }
                        else {
                            // hide circle
                            hit.base.visible = false;
                            hit.circle.visible = false;
                            for (let i = 0; i < hit.numbers.length; ++i)
                                hit.numbers[i].visible = false;
                            hit.approach.visible = false;
                        }
                    }
                }
                this.updateJudgement(hit.judgements[0], time);
            }

            this.updateSlider = function (hit, time) {
                // just make use of the duplicate part
                this.updateHitCircle(hit, time);

                let noteFullAppear = this.approachTime - hit.objectFadeInTime; // duration of opaque hit circle when approaching

                hit.body.startt = 0.0;
                hit.body.endt = 1.0;

                // set opacity of slider body
                function setbodyAlpha(alpha) {
                    hit.body.alpha = alpha;
                    for (let i = 0; i < hit.ticks.length; ++i)
                        hit.ticks[i].alpha = alpha;
                }
                let diff = hit.time - time; // milliseconds before hit.time
                if (diff <= this.approachTime && diff > noteFullAppear) {
                    // Fade in (before hit)
                    setbodyAlpha((this.approachTime - diff) / hit.objectFadeInTime);
                    if (hit.reverse) hit.reverse.alpha = hit.body.alpha;
                    if (hit.reverse_b) hit.reverse_b.alpha = hit.body.alpha;
                } else if (diff <= noteFullAppear) {
                    if (-diff > hit.fadeOutOffset) {
                        let t = clamp01((-diff - hit.fadeOutOffset) / hit.fadeOutDuration);
                        setbodyAlpha(1 - t * (2 - t));
                    }
                    else {
                        setbodyAlpha(1);
                        if (hit.reverse) hit.reverse.alpha = 1;
                        if (hit.reverse_b) hit.reverse_b.alpha = 1;
                    }
                }
                if (this.game.snakein) {
                    if (diff > 0) {
                        let t = clamp01((time - (hit.time - this.approachTime)) / (this.approachTime / 3));
                        hit.body.endt = t;
                        if (hit.reverse) {
                            let p = hit.curve.pointAt(t);
                            hit.reverse.x = p.x;
                            hit.reverse.y = p.y;
                            let p2;
                            if (t < 0.5) {
                                let p2 = hit.curve.pointAt(t + 0.005);
                                hit.reverse.rotation = Math.atan2(p.y - p2.y, p.x - p2.x);
                            } else {
                                let p2 = hit.curve.pointAt(t - 0.005);
                                hit.reverse.rotation = Math.atan2(p2.y - p.y, p2.x - p.x);
                            }
                        }
                    }
                }

                // set position of slider ball & follow circle
                // approach circle & hit circle moves along fading

                function resizeFollow(hit, time, dir) {
                    if (!hit.followLasttime) hit.followLasttime = time;
                    if (!hit.followLinearSize) hit.followLinearSize = 1;
                    let dt = time - hit.followLasttime;
                    hit.followLinearSize = Math.max(1, Math.min(2, hit.followLinearSize + dt * dir));
                    hit.followSize = hit.followLinearSize; // easing can happen here
                    hit.followLasttime = time;
                }

                if (-diff >= 0 && -diff <= hit.fadeOutDuration + hit.sliderTimeTotal) { // after hit.time & before slider disappears
                    // t: position relative to slider duration
                    let t = -diff / hit.sliderTime;
                    hit.currentRepeat = Math.min(Math.ceil(t), hit.repeat);
                    // check for slider edge hit
                    let atEnd = false;
                    if (Math.floor(t) > hit.lastrep) {
                        hit.lastrep = Math.floor(t);
                        if (hit.lastrep > 0 && hit.lastrep <= hit.repeat)
                            atEnd = true;
                    }
                    // clamp t
                    t = repeatclamp(Math.min(t, hit.repeat));

                    // Update ball and follow circle position
                    let at = hit.curve.pointAt(t);

                    hit.follow.x = at.x;
                    hit.follow.y = at.y;
                    hit.ball.x = at.x;
                    hit.ball.y = at.y;

                    if (hit.base.visible && hit.score <= 0) {
                        // the hit circle at start of slider will move if not hit
                        hit.base.x = at.x;
                        hit.base.y = at.y;
                        hit.circle.x = at.x;
                        hit.circle.y = at.y;
                        for (let i = 0; i < hit.numbers.length; ++i) {
                            hit.numbers[i].x = at.x;
                            hit.numbers[i].y = at.y;
                        }
                        hit.glow.x = at.x;
                        hit.glow.y = at.y;
                        hit.burst.x = at.x;
                        hit.burst.y = at.y;
                        hit.approach.x = at.x;
                        hit.approach.y = at.y;
                    }

                    let dx = game.mouseX - at.x;
                    let dy = game.mouseY - at.y;
                    let followPixelSize = hit.followSize * this.circleRadius;
                    let isfollowing = dx * dx + dy * dy <= followPixelSize * followPixelSize;
                    let predict = game.mouse(this.realtime);
                    let dx1 = predict.x - at.x;
                    let dy1 = predict.y - at.y;
                    isfollowing |= dx1 * dx1 + dy1 * dy1 <= (followPixelSize + predict.r) * (followPixelSize + predict.r);
                    let activated = this.game.down && isfollowing || hit.followSize > 1.01;


                    // slider tick judgement
                    if (hit.nexttick < hit.ticks.length && time >= hit.ticks[hit.nexttick].time) {
                        if (activated) {
                            hit.ticks[hit.nexttick].result = true;
                            self.playTicksound(hit, hit.ticks[hit.nexttick].time);
                            // special rule: only missing slider end will not result in a miss
                            hit.judgements[hit.judgements.length - 1].defaultScore = 50;
                        }
                        self.scoreOverlay.hit(activated ? 10 : 0, 10, time);
                        hit.nexttick++;
                    }

                    // slider edge judgement
                    // Note: being tolerant if follow circle hasn't shrinked to minimum
                    if (atEnd && activated) {
                        self.invokeJudgement(hit.judgements[hit.lastrep], 300, time);
                        self.scoreOverlay.hit(300, 300, time);
                        self.playHitsound(hit, hit.lastrep, hit.time + hit.lastrep * hit.sliderTime);
                    }

                    // sliderball & follow circle Animation
                    if (-diff >= 0 && -diff <= hit.sliderTimeTotal) {
                        // slider ball immediately emerges
                        hit.ball.visible = true;
                        hit.ball.alpha = 1;
                        // follow circie immediately emerges and gradually enlarges
                        hit.follow.visible = true;
                        if (this.game.down && isfollowing)
                            resizeFollow(hit, time, 1 / this.followZoomInTime); // expand 
                        else
                            resizeFollow(hit, time, -1 / this.followZoomInTime); // shrink
                        let followscale = hit.followSize * 0.45 * this.hitSpriteScale;
                        hit.follow.scale.x = hit.follow.scale.y = followscale;
                        hit.follow.alpha = hit.followSize - 1;
                    }
                    let timeAfter = -diff - hit.sliderTimeTotal;
                    if (timeAfter > 0) {
                        resizeFollow(hit, time, -1 / this.followZoomInTime); // shrink
                        let followscale = hit.followSize * 0.45 * this.hitSpriteScale;
                        hit.follow.scale.x = hit.follow.scale.y = followscale;
                        hit.follow.alpha = hit.followSize - 1;
                        hit.ball.alpha = this.fadeOutEasing(timeAfter / this.ballFadeOutTime);
                        let ballscale = (1 + 0.15 * timeAfter / this.ballFadeOutTime) * 0.5 * this.hitSpriteScale;
                        hit.ball.scale.x = hit.ball.scale.y = ballscale;
                    }

                    // reverse arrow
                    if (hit.repeat > 1) {
                        let finalrepfromA = hit.repeat - hit.repeat % 2; // even
                        let finalrepfromB = hit.repeat - 1 + hit.repeat % 2; // odd
                        hit.reverse.visible = (hit.currentRepeat < finalrepfromA);
                        if (hit.reverse_b)
                            hit.reverse_b.visible = (hit.currentRepeat < finalrepfromB);
                        // TODO reverse arrow fade out animation
                    }

                    // update snaking out portion
                    if (this.game.snakeout) {
                        if (hit.currentRepeat == hit.repeat) {
                            if (hit.repeat % 2 == 1) {
                                hit.body.startt = t;
                                hit.body.endt = 1.0;
                            }
                            else {
                                hit.body.startt = 0.0;
                                hit.body.endt = t;
                            }
                        }
                    }
                }

                // calculate ticks fade in/out
                for (let i = 0; i < hit.ticks.length; ++i) {
                    if (time < hit.ticks[i].appeartime) { // fade in
                        let dt = hit.ticks[i].appeartime - time;
                        hit.ticks[i].alpha *= clamp01(1 - dt / 500);
                        hit.ticks[i].scale.set(0.5 * this.hitSpriteScale * (0.5 + 0.5 * clamp01((1 - dt / 500) * (1 + dt / 500))));
                    }
                    else {
                        hit.ticks[i].scale.set(0.5 * this.hitSpriteScale);
                    }
                    if (time >= hit.ticks[i].time) {
                        let dt = time - hit.ticks[i].time;
                        if (hit.ticks[i].result) { // hit
                            hit.ticks[i].alpha *= clamp01(-Math.pow(dt / 150 - 1, 5));
                            hit.ticks[i].scale.set(0.5 * this.hitSpriteScale * (1 + 0.5 * (dt / 150) * (2 - dt / 150)));
                        }
                        else { // missed
                            hit.ticks[i].alpha *= clamp01(1 - dt / 150);
                            hit.ticks[i].tint = colorLerp(0xffffff, 0xff0000, clamp01(dt / 75));
                        }
                    }
                }

                // display hit score
                for (let i = 0; i < hit.judgements.length; ++i)
                    this.updateJudgement(hit.judgements[i], time);
                // push body/cap uniforms for this frame (v8: meshes render
                // through the pipe; no manual GL here)
                if (hit.body && typeof hit.body.sync === "function") {
                    try { hit.body.sync(); } catch (e) { console.error("slider sync failed", e); }
                }
            }

            this.updateSpinner = function (hit, time) {
                // Never accumulate spinner progress while paused or ended.
                // (Fixes pause-menu spinner exploit: time is frozen while
                // paused, but mouse deltas would otherwise keep filling.)
                if (self.game.paused || self.ended) return;
                // update rotation
                if (time >= hit.time && time <= hit.endTime) {
                    if (this.game.down) {
                        let Xr = this.game.mouseX - hit.x;
                        let Yr = this.game.mouseY - hit.y;
                        let mouseAngle = Math.atan2(Yr, Xr);
                        if (!hit.clicked) {
                            hit.clicked = true;
                        }
                        else {
                            let delta = mouseAngle - hit.lastAngle;
                            if (delta > Math.PI) delta -= Math.PI * 2;
                            if (delta < -Math.PI) delta += Math.PI * 2;
                            hit.rotation += delta;
                            hit.rotationProgress += Math.abs(delta);
                        }
                        hit.lastAngle = mouseAngle;
                    }
                    else {
                        hit.clicked = false;
                    }
                }

                // calculate opacity of spinner
                let alpha = 0;
                if (time >= hit.time - self.spinnerZoomInTime - self.spinnerAppearTime) {
                    if (time <= hit.endTime)
                        alpha = 1;
                    else
                        alpha = clamp01(1 - (time - hit.endTime) / self.spinnerFadeOutTime);
                }
                hit.top.alpha = alpha;
                hit.progress.alpha = alpha;
                hit.base.alpha = alpha;

                // calculate scales of components
                if (time < hit.endTime) {
                    // top zoom in first
                    hit.top.scale.set(0.3 * clamp01((time - (hit.time - self.spinnerZoomInTime - self.spinnerAppearTime)) / self.spinnerZoomInTime));
                    hit.base.scale.set(0.6 * clamp01((time - (hit.time - self.spinnerZoomInTime)) / self.spinnerZoomInTime));
                }
                if (time < hit.time) {
                    let t = (hit.time - time) / (self.spinnerZoomInTime + self.spinnerAppearTime);
                    if (t <= 1)
                        hit.top.rotation = -t * t * 10;
                }
                let progress = hit.rotationProgress / hit.rotationRequired;
                if (time > hit.time) {
                    hit.base.rotation = hit.rotation / 2;
                    hit.top.rotation = hit.rotation / 2;
                    hit.progress.scale.set(0.6 * (0.13 + 0.87 * clamp01(progress)));
                }
                else {
                    hit.progress.scale.set(0);
                }

                if (time >= hit.endTime) {
                    if (hit.score < 0) {
                        let points = 0;
                        if (progress >= 1) points = 300; else
                            if (progress >= 0.9) points = 100; else
                                if (progress >= 0.75) points = 50;
                        this.hitSuccess(hit, points, hit.endTime);
                    }
                }
                this.updateJudgement(hit.judgements[0], time);
            }

            this.updateHitObjects = function (time) {
                self.updateUpcoming(time);
                for (var i = self.upcomingHits.length - 1; i >= 0; i--) {
                    var hit = self.upcomingHits[i];
                    switch (hit.type) {
                        case "circle":
                            self.updateHitCircle(hit, time);
                            break;
                        case "slider":
                            self.updateSlider(hit, time);
                            break;
                        case "spinner":
                            self.updateSpinner(hit, time);
                            break;
                    }
                }
            }

            this.updateBackground = function (time) {
                if (!self.background) return;
                let fade = self.game.backgroundDimRate;
                if (time < -self.wait)
                    fade *= Math.max(0, 1 - (-self.wait - time) / self.backgroundFadeTime);
                self.background.tint = colorLerp(0xffffff, 0, fade);
            }

            this.render = function (timestamp) {
                this.realtime = new Date().getTime();
                if (window.lastPlaybackRenderTime) {
                    window.currentFrameInterval = this.realtime - window.lastPlaybackRenderTime;
                }
                window.lastPlaybackRenderTime = this.realtime;

                var time;
                if (this.audioReady) {
                    time = osu.audio.getPosition() * 1000 + self.offset;
                }
                if (typeof time !== 'undefined') {
                    // While paused, freeze gameplay state (don't advance
                    // spinners/sliders/judgements on a frozen clock).
                    if (!self.game.paused) {
                        let nextapproachtime = (waitinghitid < this.hits.length && this.hits[waitinghitid].time - (this.hits[waitinghitid].approachTime || this.approachTime) > time) ? this.hits[waitinghitid].time - (this.hits[waitinghitid].approachTime || this.approachTime) : -1;
                        this.breakOverlay.countdown(nextapproachtime, time);
                        this.updateBackground(time);
                        this.updateHitObjects(time);
                        this.scoreOverlay.update(time);
                        this.game.updatePlayerActions(time);
                        this.progressOverlay.update(time);
                        this.errorMeter.update(time);
                        self.syncVideoBG(false);
                    }
                    // Show "Skip intro" while the first object is far away.
                    try {
                        if (self.skipButton) {
                            var showSkip = self.audioReady && !self.game.paused && !self.ended &&
                                self.hits.length && (self.hits[0].time - time > 4000);
                            if (showSkip) self.skipButton.removeAttribute("hidden");
                            else self.skipButton.setAttribute("hidden", "");
                        }
                    } catch (e) { /* ignore */ }
                }
                else {
                    this.updateBackground(-100000);
                }
                this.volumeMenu.update(timestamp);
                this.loadingMenu.update(timestamp);
                // this.updateCursorPredictVisualizer();

                if (time > this.endTime) {
                    // game ends
                    if (!this.ended) {
                        this.ended = true;
                        this.pause = function () { };
                        try { if (self.osu.audio && self.osu.audio.finish) self.osu.audio.finish(); } catch (e) { /* ignore */ }
                        this.scoreOverlay.visible = false;
                        this.scoreOverlay.showSummary(this.track.metadata, this.errorMeter.record, this.retry, this.quit);
                    }
                    self.background.tint = 0xffffff;
                }
            }

            this.destroy = function () {
                // clean up
                console.log("playback:destroy");
                // Fully stop gameplay audio so a retry/quit without reload
                // can't leave a leaked source playing (the old "open a new
                // tab to fix desync/echo" workaround).
                try {
                    if (self.osu && self.osu.audio) {
                        if (typeof self.osu.audio.stop === "function") self.osu.audio.stop();
                        else if (typeof self.osu.audio.pause === "function") self.osu.audio.pause();
                    }
                } catch (e) { /* ignore */ }
                _.each(self.hits, function (hit) {
                    if (!hit.destroyed) {
                        _.each(hit.objects, function (o) { self.gamefield.removeChild(o); o.destroy(); });
                        _.each(hit.judgements, function (o) { self.gamefield.removeChild(o); o.destroy(); });
                        hit.destroyed = true;
                    }
                });
                let opt = { children: true, texture: false }
                self.scoreOverlay.destroy(opt);
                self.errorMeter.destroy(opt);
                self.loadingMenu.destroy(opt);
                self.volumeMenu.destroy(opt);
                self.breakOverlay.destroy(opt);
                self.progressOverlay.destroy(opt);
                self.gamefield.destroy(opt);
                try {
                    if (self.background) self.background.destroy();
                } catch (e) { /* background may never have loaded */ }
                self.destroyVideoBG();
                // remove skip-intro button
                try {
                    if (self.skipButton && self.skipButton.parentNode) {
                        self.skipButton.parentNode.removeChild(self.skipButton);
                    }
                    self.skipButton = null;
                } catch (e) { /* ignore */ }
                // clean up event listeners
                window.onresize = null;
                window.removeEventListener("blur", blurCallback);
                window.removeEventListener('wheel', wheelCallback);
                window.removeEventListener('keydown', pauseKeyCallback);
                window.removeEventListener('keyup', resumeKeyCallback);
                self.game.cleanupPlayerActions();
                self.render = function () { };
            };

            this.start = function () {
                console.log("start playback")
                self.started = true;
                self.osu.audio.gain.gain.value = self.game.musicVolume * self.game.masterVolume;
                self.osu.audio.playbackRate = self.playbackRate;
                self.osu.audio.preservePitch = self.mods.preservePitch;
                const leadin = self.backgroundFadeTime + self.wait;
                self.osu.audio.play(leadin);
                // start the video with the audio (per-frame sync corrects drift)
                try { if (self._videoTimer) clearTimeout(self._videoTimer); } catch (e) {}
                if (self.bgVideo || self.game.backgroundVideo) {
                    self._videoTimer = setTimeout(function () { self.syncVideoBG(true); },
                        Math.max(0, leadin / self.playbackRate));
                }
            };

            this.retry = function () {
                if (!self.game.paused) {
                    self.osu.audio.pause();
                    self.game.paused = true;
                }
                console.log("playback: retrying");
                self.destroy();
                self.constructor(self.game, self.osu, self.track);
                self.loadingMenu.hide();
                self.audioReady = true;
                self.start();
            }

            this.quit = function () {
                if (!self.game.paused) {
                    self.osu.audio.pause();
                    self.game.paused = true;
                }
                console.log("playback: quiting");
                self.destroy();
                try { if (self.osu.audio && self.osu.audio.dispose) self.osu.audio.dispose(); } catch (e) {}
                if (window.quitGame)
                    window.quitGame();
            }
        }

try{ window.Playback = typeof Playback !== "undefined" ? Playback : window.Playback; }catch(e){}


// ===== initgame.js =====
// Game entry module (loaded as <script type="module"> by jsloader after
// the classic vendor scripts). Globals used: _, sounds, localforage,
// document, window. Exposes window.Osu / window.Playback / window.game.
//import Osu from './osu.js';
//import Playback from './playback.js';
//import * as PIXI from './lib/pixi.mjs';
//import { makeSliderBallData } from './sliderBall.js';
//import { makeTrailData } from './sliderBall.js';
// Procedural cursor-trail dots for the game view (classic launchgame.js
// reads them off window: it cannot import this ESM module).
window.makeTrailData = makeTrailData;
// Bridge for the remaining classic scripts (launchgame.js): v8 ships no
// global build, so expose the module namespace where they expect it.
// (Difficulty launch is gated on window.scriptReady below, so this is
// always set before first use.)
window.PIXI = PIXI;
main();
function main() {
    // NOTE: no WebGL probe here; v8 removed PIXI.utils. launchgame awaits
    // app.init({ preference: 'webgl' }) and shows a banner on failure.
    window.Osu = Osu;
    window.Playback = Playback;
    // setup compatible audio context
    window.AudioContext = window.AudioContext || window.webkitAudioContext;

    // initialize global game variables
    var game = {
        window: window,
        stage: null,
        scene: null,
        updatePlayerActions: function(){},

        // note: preference values here will be overwritten by gamesettings (in settings.js)
        // display
        backgroundDimRate: 0.7,
        backgroundBlurRate: 0.0,
        cursorSize: 1.0,
        showhwmouse: false,
        snakein: true,
        snakeout: true,
        backgroundVideo: false,

        // audio
        masterVolume: 0.7,
        effectVolume: 1.0,
        musicVolume: 1.0,
        beatmapHitsound: true,
        globalOffset: 0,

        // input
        allowMouseButton: false,
        allowMouseScroll: true,
        K1keycode: 90,
        K2keycode: 88,
        ESCkeycode: 27,
        ESC2keycode: 27,

        // mods
        autoplay: false,
        autopilot: false,
        relax: false,
        nightcore: false,
        daycore: false,
        doubletime: false,
        halftime: false,
        hardrock: false,
        easy: false,
        hidden: false,

        // skin mods
        hideNumbers: false,
        hideGreat: false,
        hideFollowPoints: false,

        // cursor info
        mouseX: 0, // in osu pixel, probably negative or exceeding 512
        mouseY: 0,
        mouse: null, // return {x,y,r} in osu pixel, probably negative or exceeding 512
        K1down: false,
        K2down: false,
        M1down: false,
        M2down: false,
        down: false,

        finished : false,
        sample: [{}, {}, {}, {}],
        sampleSet: 1
    };
    window.currentFrameInterval = 16;
    window.game = game;
    if (window.gamesettings)
        window.gamesettings.loadToGame();
    window.skinReady = false;
    window.soundReady = false;
    window.scriptReady = false;
    game.stage = new PIXI.Container();
    game.cursor = null;


    // load skin & game cursor
    PIXI.Assets.load(['fonts/venera.fnt', 'sprites.json']).then((resources) => {
        window.skinReady = true;
        document.getElementById("skin-progress").classList.add("finished");
        document.body.classList.add("skin-ready");
    
        window.Skin = resources['sprites.json'].textures;
        // Swap the atlas slider ball for a procedural osu!-style one: the
        // baked sprite is ~12% opaque black, so the clipped body edge
        // shows through the thumb (slider looks cut off underneath it).
        // Stable's ball is an opaque white core sized to the track; the
        // generated buffer is premultiplied, hence the alphaMode below.
        try {
            const ball = makeSliderBallData();
            window.Skin["sliderb.png"] = new PIXI.Texture({
                source: new PIXI.BufferImageSource({
                    resource: ball.data, width: ball.width, height: ball.height,
                    alphaMode: 'premultiplied-alpha',
                }),
            });
        } catch (e) { console.warn("slider ball texture:", e); }
    });
    


    // load sounds
    // load hitsound set
    var sample = [
        'hitsounds/normal-hitnormal.ogg',
        'hitsounds/normal-hitwhistle.ogg',
        'hitsounds/normal-hitfinish.ogg',
        'hitsounds/normal-hitclap.ogg',
        'hitsounds/normal-slidertick.ogg',
        'hitsounds/soft-hitnormal.ogg',
        'hitsounds/soft-hitwhistle.ogg',
        'hitsounds/soft-hitfinish.ogg',
        'hitsounds/soft-hitclap.ogg',
        'hitsounds/soft-slidertick.ogg',
        'hitsounds/drum-hitnormal.ogg',
        'hitsounds/drum-hitwhistle.ogg',
        'hitsounds/drum-hitfinish.ogg',
        'hitsounds/drum-hitclap.ogg',
        'hitsounds/drum-slidertick.ogg',
        'hitsounds/combobreak.ogg',
    ];
    var issafariBrowser = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
    if(issafariBrowser){
        sample = sample.map(path => {
            const pathSplited = path.split('.');
            pathSplited.pop();
            pathSplited.push('wav');
            return pathSplited.join('.');
        })
    }
    sounds.whenLoaded = function(){
        game.sample[1].hitnormal = sounds[sample[0]];
        game.sample[1].hitwhistle = sounds[sample[1]];
        game.sample[1].hitfinish = sounds[sample[2]];
        game.sample[1].hitclap = sounds[sample[3]];
        game.sample[1].slidertick = sounds[sample[4]];
        game.sample[2].hitnormal = sounds[sample[5]];
        game.sample[2].hitwhistle = sounds[sample[6]];
        game.sample[2].hitfinish = sounds[sample[7]];
        game.sample[2].hitclap = sounds[sample[8]];
        game.sample[2].slidertick = sounds[sample[9]];
        game.sample[3].hitnormal = sounds[sample[10]];
        game.sample[3].hitwhistle = sounds[sample[11]];
        game.sample[3].hitfinish = sounds[sample[12]];
        game.sample[3].hitclap = sounds[sample[13]];
        game.sample[3].slidertick = sounds[sample[14]];
        game.sampleComboBreak = sounds[sample[15]];
        window.soundReady = true;
        document.getElementById("sound-progress").classList.add("finished");
        document.body.classList.add("sound-ready");
    };
    sounds.load(sample);


    PIXI.Sprite.prototype.bringToFront = function() {
        if (this.parent) {
            var parent = this.parent;
            parent.removeChild(this);
            parent.addChild(this);
        }
    }

    // load script done
    window.scriptReady = true;
    document.getElementById("script-progress").classList.add("finished");
    document.body.classList.add("script-ready");

    // load play history
    if (window.localforage) {
        localforage.getItem("playhistory1000", function(err, item) {
            if (!err && item && item.length) {
                window.playHistory1000 = item;
            }
        })
    }

    // prevent all drag-related events
    window.addEventListener("drag", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragend", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragenter", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragexit", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragleave", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragover", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("dragstart", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
    window.addEventListener("drop", function(e){e=e||window.event; e.preventDefault(); e.stopPropagation();});
}


})();
