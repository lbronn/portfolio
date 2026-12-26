export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'property-no-vendor-prefix': [true, { ignoreProperties: ['-webkit-backdrop-filter', '-webkit-mask'] }],
    'value-keyword-case': ['lower', { ignoreKeywords: ['currentColor'] }],
    'no-descending-specificity': null, // off until #5: the fix is moving rules between files
  },
};
