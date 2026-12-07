// Stillbloom only schedules local reminders on the iPhone; it never receives push notifications.
// expo-notifications adds the push (aps-environment) entitlement by default, so remove it to keep
// the app's capabilities to what it actually uses.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
