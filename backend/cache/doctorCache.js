const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';
const doctorCache = new NodeCache({ stdTTL: 60 });

module.exports = {
  doctorCache,
  DOCTORS_CACHE_KEY,
};
