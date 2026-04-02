#!/usr/bin/env node

/**
 * EAS Build Version Helper
 * 
 * Utility to extract semver from git tags and calculate versionCode for Android builds.
 * Ensures reproducible versioning: git tags define major.minor.patch, 
 * and versionCode is computed deterministically from tag + build number.
 * 
 * Usage:
 *   node scripts/eas-version-helper.js --tag v1.0.5 --build-number 42
 *   node scripts/eas-version-helper.js --current-tag
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Parse semver string (e.g., "v1.0.5" or "1.0.5") into components
 * @param {string} tag - Semantic version tag
 * @returns {Object} { major, minor, patch, prerelease, metadata }
 */
function parseSemver(tag) {
  // Remove leading 'v' if present
  const clean = tag.startsWith('v') ? tag.slice(1) : tag;
  
  // Regex: major.minor.patch[-prerelease][+metadata]
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?(?:\+([a-zA-Z0-9.-]+))?$/);
  
  if (!match) {
    throw new Error(`Invalid semver format: "${tag}". Expected format: v1.0.0 or 1.0.0`);
  }
  
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4] || null,
    metadata: match[5] || null,
  };
}

/**
 * Convert semver to Android versionCode (numeric, monotonically increasing)
 * Formula: MAJOR * 1000000 + MINOR * 10000 + PATCH * 100 + BUILD_NUMBER_OFFSET
 * 
 * Examples:
 *   v1.0.0 + build 1 → 1000001
 *   v1.0.5 + build 42 → 1000542
 *   v2.3.10 + build 99 → 2031099
 * 
 * Constraint: versionCode < 2^31 - 1 (Android limit)
 * 
 * @param {number} major 
 * @param {number} minor 
 * @param {number} patch 
 * @param {number} buildNumber - Sequential build number, must be 0-99
 * @returns {number} Android versionCode
 */
function calculateVersionCode(major, minor, patch, buildNumber = 0) {
  if (buildNumber > 99) {
    throw new Error(`Build number must be 0-99 (received: ${buildNumber})`);
  }
  if ([major, minor, patch].some(v => v > 999)) {
    throw new Error(`Major/minor/patch must be <= 999 (received: ${major}.${minor}.${patch})`);
  }
  
  const versionCode = major * 1000000 + minor * 10000 + patch * 100 + buildNumber;
  
  if (versionCode >= Math.pow(2, 31) - 1) {
    throw new Error(`versionCode ${versionCode} exceeds Android limit`);
  }
  
  return versionCode;
}

/**
 * Get current git tag (latest tag reachable from HEAD)
 * @returns {string} Git tag (e.g., "v1.0.5")
 */
function getCurrentTag() {
  try {
    const tag = execSync('git describe --tags --abbrev=0', { encoding: 'utf-8' }).trim();
    return tag;
  } catch (error) {
    throw new Error('No git tags found. Create a tag first: git tag v1.0.0 && git push origin v1.0.0');
  }
}

/**
 * Get current git commit SHA (short)
 * @returns {string} Commit SHA (short form)
 */
function getCurrentCommitSHA(short = true) {
  try {
    const format = short ? '%h' : '%H';
    const sha = execSync(`git log -1 --format=${format}`, { encoding: 'utf-8' }).trim();
    return sha;
  } catch (error) {
    throw new Error('Failed to get git commit SHA');
  }
}

/**
 * Build version metadata object
 * @param {Object} opts Options
 * @returns {Object} Version metadata
 */
function buildVersionInfo(opts = {}) {
  const {
    tag = null,
    buildNumber = 0,
    commitSHA = null,
    timestamp = new Date().toISOString(),
  } = opts;
  
  const finalTag = tag || getCurrentTag();
  const semver = parseSemver(finalTag);
  const versionCode = calculateVersionCode(semver.major, semver.minor, semver.patch, buildNumber);
  const finalCommitSHA = commitSHA || getCurrentCommitSHA(true);
  
  return {
    version: `${semver.major}.${semver.minor}.${semver.patch}`,
    versionCode,
    tag: finalTag,
    commitSHA: finalCommitSHA,
    buildNumber,
    timestamp,
    isPrerelease: semver.prerelease !== null,
    prerelease: semver.prerelease,
  };
}

/**
 * Write version info to file (for downstream CI steps to consume)
 * @param {Object} versionInfo 
 * @param {string} outputPath 
 */
function writeVersionInfo(versionInfo, outputPath = 'build-info.json') {
  const fullPath = path.resolve(outputPath);
  fs.writeFileSync(fullPath, JSON.stringify(versionInfo, null, 2));
  console.log(`Version info written to ${fullPath}`);
}

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const nextArg = argv[i + 1];
      if (nextArg && !nextArg.startsWith('--')) {
        args[key] = nextArg;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

/**
 * Main CLI entry point
 */
function main() {
  const args = parseArgs(process.argv);
  
  try {
    // Mode 1: Get current tag info
    if (args['current-tag']) {
      const tag = getCurrentTag();
      const sha = getCurrentCommitSHA(true);
      console.log(JSON.stringify({
        tag,
        commitSHA: sha,
      }, null, 2));
      return;
    }
    
    // Mode 2: Calculate version info (tag + build number)
    const tag = args['tag'] || getCurrentTag();
    const buildNumber = parseInt(args['build-number'] || '0', 10);
    
    const versionInfo = buildVersionInfo({
      tag,
      buildNumber,
      commitSHA: args['commit-sha'] || null,
      timestamp: args['timestamp'] || new Date().toISOString(),
    });
    
    // Output to stdout
    console.log(JSON.stringify(versionInfo, null, 2));
    
    // Optionally write to file
    if (args['output']) {
      writeVersionInfo(versionInfo, args['output']);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error('\nUsage:');
    console.error('  node scripts/eas-version-helper.js --current-tag');
    console.error('  node scripts/eas-version-helper.js --tag v1.0.5 --build-number 42 --output build-info.json');
    console.error('  node scripts/eas-version-helper.js --tag v1.0.5 --build-number 42 --commit-sha abc123def');
    process.exit(1);
  }
}

// Export for use as module
module.exports = {
  parseSemver,
  calculateVersionCode,
  getCurrentTag,
  getCurrentCommitSHA,
  buildVersionInfo,
  writeVersionInfo,
};

// Run if called as script
if (require.main === module) {
  main();
}
