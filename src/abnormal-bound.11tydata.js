const product = require('./_data/abnormalBound');

module.exports = {
  layout: 'base.njk',
  permalink: '/abnormal-bound/',
  titleExact: product.emptyDocumentTitle,
  description: product.tagline,
  bodyClass: 'ab-page',
  extraStylesheet: '/assets/abnormal-bound.css',
  extraScript: '/assets/abnormal-bound.js',
};
