/* Body Atlas 3D runtime entry. Rebuild graphics.js with build-graphics.cjs. */
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
globalThis.Atlas3D = {T, mergeGeometries};
