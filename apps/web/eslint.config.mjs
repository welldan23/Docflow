import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { baseConfig } from '../../eslint.base.mjs';

const config = [...baseConfig, ...nextVitals, ...nextTs];
export default config;
