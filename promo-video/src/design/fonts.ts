import { loadFont as loadBricolage } from '@remotion/google-fonts/BricolageGrotesque';
import { loadFont as loadAtkinson } from '@remotion/google-fonts/AtkinsonHyperlegibleNext';

const bricolage = loadBricolage('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin', 'latin-ext'],
});

const atkinson = loadAtkinson('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin', 'latin-ext'],
});

export const FONTS = {
  headline: bricolage.fontFamily,
  body: atkinson.fontFamily,
} as const;
