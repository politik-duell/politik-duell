import React from 'react';
import { Composition } from 'remotion';
import { PolitikDuellPromo } from './PolitikDuellPromo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PolitikDuellPromo"
        component={PolitikDuellPromo}
        durationInFrames={1320}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{
          enableSfxAudio: true,
          bgm: true,
        }}
      />
    </>
  );
};
