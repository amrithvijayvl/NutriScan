const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const existingBlockList = config.resolver.blockList;
const duplicateProjectPath = path
  .resolve(__dirname, 'food')
  .replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');
const pathSeparator = path.sep === '\\' ? '\\\\' : '\\/';

config.resolver.blockList = new RegExp(
  `${existingBlockList.source}|${duplicateProjectPath}(?:${pathSeparator}|$)`,
  existingBlockList.flags,
);

module.exports = config;
