import * as stylex from '@stylexjs/stylex';
import { colors } from '../../styles/tokens.stylex';

const small = '@media (min-width: 640px)';
const smallPointer = '@media (hover: hover) and (min-width: 640px)';

export const styles = stylex.create({
  footer: {
    alignItems: 'center',
    color: {
      default: colors.muted,
      ':is([data-theme="dark"] *)': colors.mutedDark,
    },
    display: 'flex',
    flexDirection: {
      default: 'column',
      [small]: 'row',
    },
    flexWrap: 'wrap',
    fontSize: {
      default: '1rem',
      [small]: '0.75rem',
    },
    fontWeight: 600,
    justifyContent: {
      default: 'center',
      [small]: 'space-between',
    },
    lineHeight: {
      default: '1.5rem',
      [small]: '1rem',
    },
    paddingBlockEnd: '1rem',
    paddingBlockStart: '5rem',
    rowGap: '1.5rem',
    textAlign: 'center',
    verticalAlign: 'top',
    marginTop: 'auto',
    width: '100%',
  },
  illustration: {
    display: 'block',
    height: 'auto',
    width: '100%',
  },
  copyright: {
    marginInlineEnd: {
      default: 0,
      [small]: '1rem',
    },
    maxWidth: '100%',
  },
  credit: {
    display: 'inline-block',
    maxWidth: '100%',
  },
  navigation: {
    columnGap: {
      default: '0.5rem',
      [small]: 0,
    },
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  navigationLink: {
    paddingBlock: {
      default: '0.5rem',
      [small]: 0,
    },
    paddingInline: '1rem',
    textDecoration: {
      default: 'none',
      [smallPointer]: {
        ':hover': 'underline',
      },
    },
    borderInlineStartColor: {
      default: 'transparent',
      [small]: colors.subtle,
    },
    borderInlineStartStyle: {
      default: 'none',
      [small]: 'solid',
    },
    borderInlineStartWidth: {
      default: 0,
      [small]: '1px',
      ':first-child': 0,
    },
    color: {
      default: 'inherit',
      [smallPointer]: {
        ':hover': colors.text,
      },
    },
  },
});
