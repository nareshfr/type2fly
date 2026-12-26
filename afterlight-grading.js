'use strict';

// Display-like RGB at the input to Afterlight's existing tone curves.
// Each band holds [red gain, green gain, blue gain, saturation].
// Anchors are luma values for the three bands, before the vignette.
const AfterlightGrading = (() => {
  const profiles = {
    midnight: {
      shadows: [.79, .79, .85, .78],
      mids: [1.08, 1.18, 1.18, .94],
      lights: [1.19, 1.09, 1.01, 1.22],
      anchors: [.043, .27, .68]
    },
    holographic: {
      // Reserve headroom for the cyan and rose projections composited later.
      shadows: [1.02, .97, .90, .61],
      mids: [1.035, .91, .98, 1.02],
      lights: [.91, .96, .92, 1.06],
      anchors: [.07, .36, .67]
    },
    amber: {
      shadows: [.86, .84, .82, .91],
      mids: [1.04, 1.07, 1.06, .92],
      lights: [1.02, 1.04, 1.01, 1.03],
      anchors: [.09, .48, .96]
    },
    reclaimed: {
      shadows: [.80, .88, .82, 1.08],
      mids: [1.04, 1.02, .96, .93],
      lights: [1.04, 1.04, 1.035, .74],
      anchors: [.065, .43, .82]
    },
    whiteout: {
      shadows: [.79, .83, .90, .81],
      mids: [.94, .96, 1.01, .89],
      lights: [1.06, 1.07, 1.08, .75],
      anchors: [.18, .52, .79]
    }
  };

  // Interpolate once per frame, sharing the same uniform buffers across
  // materials. Dust already fades out as the reservoir takes over.
  function create() {
    const buffers = {
      shadows: new Float32Array(4), mids: new Float32Array(4),
      lights: new Float32Array(4), anchors: new Float32Array(3)
    };
    const bands = Object.keys(buffers);
    function update({district, dust, reclaimed, winter}) {
      const cold = winter.value;
      const green = reclaimed.value * (1 - cold);
      const desert = dust.value * (1 - cold);
      const city = Math.max(0, 1 - desert - green - cold);
      const holo = city * district.value;
      for (const band of bands) {
        const dst = buffers[band];
        for (let i = 0; i < dst.length; i++) {
          dst[i] = profiles.midnight[band][i] * (city - holo)
                 + profiles.holographic[band][i] * holo
                 + profiles.amber[band][i] * desert
                 + profiles.reclaimed[band][i] * green
                 + profiles.whiteout[band][i] * cold;
        }
      }
    }
    return { update, uniforms: {
      gradeShadows: {value: buffers.shadows}, gradeMids: {value: buffers.mids},
      gradeLights: {value: buffers.lights}, gradeAnchors: {value: buffers.anchors}
    }};
  }

  const shader = `
    uniform vec4 gradeShadows, gradeMids, gradeLights;
    uniform vec3 gradeAnchors;
    const vec3 gradeLuma=vec3(.2126,.7152,.0722);

    vec3 sceneGrade(vec3 color){
      float y=dot(color,gradeLuma);
      vec4 band=mix(gradeShadows,gradeMids,smoothstep(gradeAnchors.x,gradeAnchors.y,y));
      band=mix(band,gradeLights,smoothstep(gradeAnchors.y,gradeAnchors.z,y));
      // Leave very bright coloured emitters room for the shoulder.
      float chroma=mix(band.a,1.,smoothstep(.74,1.32,max(color.r,max(color.g,color.b))));
      return max(vec3(0.),mix(vec3(y),color,chroma)*band.rgb);
    }

    // Selective trims before atmospheric blending. Use the surface outputs
    // directly so similarly coloured fog and concrete stay independent.
    struct SplitGrade {
      vec3 lowGain;
      vec3 highGain;
      vec2 range;
      vec2 saturation;
    };
    const SplitGrade amberStone=SplitGrade(vec3(.94,.92,.90),vec3(1.08,1.12,1.15),vec2(.06,.42),vec2(.75,.42));
    const SplitGrade amberSand=SplitGrade(vec3(.98,1.06,.94),vec3(1.13,1.28,1.24),vec2(.10,.58),vec2(.83,.77));
    const SplitGrade amberAir=SplitGrade(vec3(1.01,.88,.68),vec3(1.,1.10,.95),vec2(.43,1.),vec2(1.26,.82));
    const vec2 amberFade=vec2(210.,1260.);
    const SplitGrade reclaimedLeaves=SplitGrade(vec3(.90,1.13,1.08),vec3(1.03,1.09,1.06),vec2(.045,.39),vec2(1.13,.95));
    const SplitGrade reclaimedWater=SplitGrade(vec3(.57,.83,.80),vec3(1.,1.,1.),vec2(.29,.72),vec2(1.25,.93));
    const SplitGrade whiteoutIce=SplitGrade(vec3(.70,1.11,1.18),vec3(.98,1.04,1.06),vec2(.36,.74),vec2(1.33,1.03));

    vec3 splitGrade(vec3 rgb, SplitGrade grade, float fade, float weight){
      float y=dot(rgb,gradeLuma);
      float t=smoothstep(grade.range.x,grade.range.y,y);
      vec3 gain=mix(grade.lowGain,grade.highGain,t);
      float chroma=mix(grade.saturation.x,grade.saturation.y,t);
      vec3 adjusted=mix(vec3(y),rgb,chroma)*gain;
      return mix(rgb,mix(adjusted,vec3(y),fade),weight);
    }
    vec3 amberSurface(vec3 rgb, SplitGrade grade, float distanceToEye){
      return splitGrade(rgb,grade,smoothstep(amberFade.x,amberFade.y,distanceToEye),dust);
    }
  `;
  return { create, shader };
})();
