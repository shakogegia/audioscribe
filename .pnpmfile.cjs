// TypeScript 7 (native) is used for the app and `next build`, but
// typescript-eslint does not support TS 7.0 yet. Give the lint toolchain its
// own private TypeScript 6 install instead of the root TS 7 peer.
// Remove once typescript-eslint supports TS 7 (typescript-eslint#10940).
const TS6 = "6.0.3";
const LINT_PACKAGES = /^(typescript-eslint|@typescript-eslint\/.+|ts-api-utils|eslint-config-next)$/;

module.exports = {
  hooks: {
    readPackage(pkg) {
      if (LINT_PACKAGES.test(pkg.name)) {
        if (pkg.peerDependencies) delete pkg.peerDependencies.typescript;
        if (pkg.peerDependenciesMeta) delete pkg.peerDependenciesMeta.typescript;
        pkg.dependencies = { ...pkg.dependencies, typescript: TS6 };
      }
      return pkg;
    },
  },
};
