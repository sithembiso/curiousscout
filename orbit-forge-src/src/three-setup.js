// Runs before any other module makes a colour. three.js 0.152+ treats '#rrggbb' colours as sRGB and converts
// them to linear; Orbit Forge's colours and shaders were tuned with the old behaviour (hex values used as-is,
// with convertSRGBToLinear() where a shader needs linear), so keep that.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;
// three.js 0.155+ dropped the old light units, which quietly multiplied every light by PI. Lights are made
// with LI * the old intensity so the scene keeps its brightness.
export const LI = Math.PI;
