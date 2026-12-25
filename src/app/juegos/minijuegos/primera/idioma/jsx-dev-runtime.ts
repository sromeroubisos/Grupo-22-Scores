import { Fragment, jsxDEV as dev } from 'react/jsx-dev-runtime';
import { traducir } from './jsx-runtime';

export { Fragment };
export type { JSX } from 'react/jsx-runtime';
type Dev = (type: unknown, props: Record<string, unknown>, ...rest: unknown[]) => unknown;
export const jsxDEV = ((type, props, ...rest) => (dev as unknown as Dev)(type, traducir(type, props), ...rest)) as Dev;
