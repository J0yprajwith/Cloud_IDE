const path = require('path');

// True when target is a file or folder inside base (and not base itself)
function isInside(base, target) {
  const relative = path.relative(path.resolve(base), path.resolve(target));
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

module.exports = { isInside };
