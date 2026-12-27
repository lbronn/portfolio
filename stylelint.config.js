export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'property-no-vendor-prefix': [true, { ignoreProperties: ['-webkit-backdrop-filter', '-webkit-mask'] }],
    'value-keyword-case': ['lower', { ignoreKeywords: ['currentColor'] }],
  },
};
