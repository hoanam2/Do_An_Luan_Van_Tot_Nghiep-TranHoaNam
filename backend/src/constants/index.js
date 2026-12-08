const roles = require('./roles');
const statuses = require('./statuses');
const validation = require('./validation');

module.exports = {
  ...roles,
  ...statuses,
  ...validation,
};
