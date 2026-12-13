export default {
  id: 'after-closing',
  entry: 'src/main.js',
  html: 'src/index.html',
  css: ['src/style.css'],
  out: 'dist/After Closing.html',
  testOut: 'dist/After Closing.test.html',
  target: ['chrome113', 'safari17', 'firefox121'],
  licenses: ['node_modules/web-fps-engine/LICENSE'],
  budgets: {
    html: 4.0e6,
    js: 2.4e6,
  },
  verify: {
    noExternalUrls: true,
    roundTrip: true,
  },
}
