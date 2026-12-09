import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

export function PostProcessing({ quality }) {
  if (quality === "low") return null;

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {quality === "high" && (
        <N8AO halfRes aoRadius={1.6} intensity={2.2} distanceFalloff={0.8} quality="medium" />
      )}
      <Bloom
        mipmapBlur
        luminanceThreshold={1.05}
        luminanceSmoothing={0.25}
        intensity={0.7}
        radius={0.65}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.25} darkness={0.7} />
      <SMAA />
    </EffectComposer>
  );
}
