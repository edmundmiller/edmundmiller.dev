import * as stylex from '@stylexjs/stylex';
import { colors, effects, motion } from '../../styles/tokens.stylex';

const small = '@media (min-width: 640px)';

export const styles = stylex.create({
  date: {
    gridRow: {
      default: 'auto',
      [small]: 'span 2',
    },
    color: {
      default: colors.muted,
      ':is([data-theme="dark"] *)': colors.mutedDark,
    },
    minWidth: '120px',
  },
  description: {
    gridColumn: {
      default: 'auto',
      [small]: 2,
    },
    overflow: 'hidden',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: 3,
    display: '-webkit-box',
    fontStyle: 'italic',
  },
  draft: {
    color: {
      default: colors.draft,
      ':is([data-theme="dark"] *)': colors.draftDark,
    },
  },
  titleLink: {
    backgroundPosition: 'bottom',
    backgroundImage: {
      default: effects.cactusUnderline,
      ':hover': effects.cactusUnderlineHover,
    },
    backgroundRepeat: 'repeat-x',
    backgroundSize: '100% 6px',
    color: {
      default: 'inherit',
      ':hover': colors.link,
    },
    transitionDuration: motion.normal,
    transitionProperty: 'color',
  },
});
