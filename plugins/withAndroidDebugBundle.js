const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withAndroidDebugBundle(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const contents = modConfig.modResults.contents;
    if (contents.includes('debuggableVariants = []')) return modConfig;

    const reactBlock = /(\nreact\s*\{\s*\n)/;
    if (!reactBlock.test(contents)) {
      throw new Error('Could not find the React Gradle configuration block.');
    }

    modConfig.modResults.contents = contents.replace(
      reactBlock,
      '$1    debuggableVariants = []\n',
    );
    return modConfig;
  });
};
