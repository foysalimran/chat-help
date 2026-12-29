// Load plugins
const gulp = require("gulp");
const plumber = require("gulp-plumber");
const sass = require("gulp-sass")(require("sass"));
const notify = require("gulp-notify");
const wpPot = require("gulp-wp-pot");
const clean = require("gulp-clean");
const rename = require("gulp-rename");
const zip = require("gulp-zip");
const cleanCSS = require("gulp-clean-css");
const uglify = require("gulp-uglify");
const package = require("./package.json");
const rtlcss = require("gulp-rtlcss");

// Paths
//
// NOTE: the admin UI is a React app built by Vite (see chat-help-react/, output
// to src/Admin/assets/js/chat-help-admin.{js,css}); gulp no longer builds any
// admin assets. The old Codestar `src/Admin/Framework/` was removed in the React
// migration, so all of its gulp tasks were removed with it. Mirrors chat-help-pro,
// plus the free-only ReviewNotice stylesheet.
const paths = {
  scss: {
    src: "src/Frontend/assets/css/**/*.css",
    dest: "src/Frontend/assets/css/",
  },
  js: {
    src: "src/Frontend/assets/js/**/*.js",
    dest: "src/Frontend/assets/js/",
  },
  // Free-only: the review / offer notice shown in wp-admin.
  reviewNotice: {
    src: "src/Admin/ReviewNotice/assets/css/**/*.css",
    dest: "src/Admin/ReviewNotice/assets/css/",
  },
};

// Error handler
const onError = function (err) {
  notify.onError({
    title: "Gulp",
    subtitle: "Failure!",
    message: "Error: <%= error.message %>",
    sound: "Basso",
  })(err);
  this.emit("end");
};

// Generate .pot file
gulp.task("makepot", function () {
  return (
    gulp
      .src("**/*.php")
      .pipe(
        plumber({
          errorHandler: onError,
        }),
      )
      .pipe(
        wpPot({
          domain: "chat-help",
          package: "Chat Whatsapp",
        }),
      )
      // Change Plugin File Name
      .pipe(gulp.dest("languages/chat-help.pot"))
  );
});

gulp.task("rtl", function () {
  return gulp
    .src(`src/Frontend/assets/css/chat-help-style.css`)
    .pipe(rtlcss())
    .pipe(rename({ suffix: "-rtl" }))
    .pipe(gulp.dest("src/Frontend/assets/css"));
});

// Clean zip and build directories
gulp.task("clean-zip", function () {
  return gulp
    .src("./*.zip", {
      read: false,
      allowEmpty: true,
    })
    .pipe(clean());
});

gulp.task("clean-build", function () {
  return gulp
    .src("./build", {
      read: false,
      allowEmpty: true,
    })
    .pipe(clean());
});

// Copy files to build directory
gulp.task("copy", function () {
  return gulp
    .src([
      "./**/*.*",
      "!./build/**",
      "!./chat-help-react/**",
      "!src/Frontend/assets/**/*.map",
      "!src/Admin/assets/js/**/*.html",
      "!src/Frontend/assets/react/**",
      "!src/Frontend/assets/scss/**",
      "!src/Frontend/assets/sass/**",
      "!src/Frontend/assets/.sass-cache",
      "!./node_modules/**",
      // Nested installs too (e.g. src/Frontend/blocks/node_modules), otherwise
      // the block build's dependencies end up inside the release zip.
      "!./**/node_modules/**",
      "!./v2-library/**",
      "!./test/**",
      "!./.docz/**",
      "!./**/*.zip",
      "!.github",
      "!.vscode",
      "!./readme.md",
      "!./RELEASING.md",
      "!.DS_Store",
      "!./**/.DS_Store",
      "!./LICENSE.txt",
      "!./*.lock",
      "!./*.js",
      "!./*.json",
      "!yarn-error.log",
      "!bin/**",
      "!tests/**",
      "!.env",
      "!vendor/bin/**",
      "!vendor/doctrine/**",
      "!vendor/myclabs/**",
      "!vendor/nikic/**",
      "!vendor/phar-io/**",
      "!vendor/phpdocumentor/**",
      "!vendor/phpspec/**",
      "!vendor/phpunit/**",
      "!vendor/sebastian/**",
      "!vendor/theseer/**",
      "!vendor/webmozart/**",
      "!vendor/yoast/**",
      "!vendor/dealerdirect/**",
      "!vendor/phpcsstandards/**",
      "!vendor/squizlabs/**",
      "!vendor/wp-coding-standards/**",
      "!.phpunit.result.cache",
      "!.travis.yml",
      "!phpunit.xml.dist",
      "!phpunit.xml",
      "!phpcs.xml",
      "!phpcs.xml.dist",
      "!src/Frontend/assets/css/fonts/icofont.eot",
      "!src/Frontend/assets/css/fonts/icofont.svg",
      "!src/Frontend/assets/css/fonts/icofont.ttf",
      "!src/Frontend/blocks/src/**",
      "!src/Frontend/blocks/node_modules/**",
      "!src/Frontend/blocks/package.json",
      "!src/Frontend/blocks/yarn.lock",
      "!src/Frontend/blocks/package-lock.json",
      "!chat-help-react/node_modules/**",
      "!src/Admin/assets/js/index.html",
      "!src/Admin/assets/js/vite.svg",
    ])
    .pipe(gulp.dest("build/chat-help/"));
});

// Create a zip file
gulp.task("make-zip", function () {
  return gulp
    .src("./build/**/*.*")
    .pipe(zip(`chat-help-v${package.version}.zip`))
    .pipe(gulp.dest("./"));
});

// Clean only minified CSS files
gulp.task("cleanMinifiedCSS", function () {
  return gulp
    .src(`${paths.scss.dest}/*.min.css`, { read: false, allowEmpty: true })
    .pipe(clean());
});

// Clean only minified JavaScript files
gulp.task("cleanMinifiedJs", function () {
  return gulp
    .src(`${paths.js.dest}/*.min.js`, { read: false, allowEmpty: true })
    .pipe(clean());
});

gulp.task("cleanMinifiedReviewNoticeCSS", function () {
  return gulp
    .src(`${paths.reviewNotice.dest}/*.min.css`, {
      read: false,
      allowEmpty: true,
    })
    .pipe(clean());
});

// Minify CSS
gulp.task("minify-css", function () {
  return gulp
    .src(paths.scss.src)
    .pipe(sass().on("error", sass.logError))
    .pipe(cleanCSS())
    .pipe(rename({ suffix: ".min" }))
    .pipe(gulp.dest(paths.scss.dest));
});

// Minify JS
gulp.task("minify-js", function () {
  return gulp
    .src(paths.js.src)
    .pipe(uglify())
    .pipe(rename({ suffix: ".min" }))
    .pipe(gulp.dest(paths.js.dest));
});

gulp.task("minify-review-notice-css", function () {
  return gulp
    .src(paths.reviewNotice.src)
    .pipe(cleanCSS())
    .pipe(rename({ suffix: ".min" }))
    .pipe(gulp.dest(paths.reviewNotice.dest));
});

// Watch for changes
gulp.task("watch", function () {
  gulp.watch(paths.scss.src, gulp.series("cleanMinifiedCSS", "minify-css"));
  gulp.watch(paths.js.src, gulp.series("cleanMinifiedJs", "minify-js"));
  gulp.watch(
    paths.reviewNotice.src,
    gulp.series("cleanMinifiedReviewNoticeCSS", "minify-review-notice-css"),
  );
});

// Export tasks
exports.default = gulp.series(
  "clean-zip",
  "clean-build",
  "cleanMinifiedCSS",
  "minify-css",
  "cleanMinifiedJs",
  "minify-js",
  "cleanMinifiedReviewNoticeCSS",
  "minify-review-notice-css",
  "makepot",
  "rtl",
  "copy",
  "make-zip",
);

exports.minifyCss = gulp.series("cleanMinifiedCSS", "minify-css");
exports.minifyJs = gulp.series("cleanMinifiedJs", "minify-js");
exports.watch = gulp.series("watch");
