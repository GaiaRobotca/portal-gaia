/* Holiday campaign planning and single-attempt dispatch with injected private storage. */
const GaiaChristmas = (() => {
  const id = "GAIA-NATAL-2026";
  function audience(members, validEmail) {
    let active = 0, duplicate = 0, missing = 0;
    const recipients = new Map();
    for (const member of members.filter(m => m && m.active !== false)) {
      active++;
      const address = String(member.email || '').trim().toLowerCase();
      if (!validEmail(address)) { missing++; continue; }
      if (recipients.has(address)) { duplicate++; continue; }
      recipients.set(address, { address, name: member.name });
    }
    return { active, duplicate, missing, recipients: [...recipients.values()] };
  }

  async function deliver({ recipients, reserve, finish, send }) {
    for (const recipient of recipients) {
      if (!await reserve(recipient)) continue;
      let status;
      try {
        const response = await send(recipient);
        status = Number(response?.status) === 200 ? 'accepted' : 'unknown';
      } catch (error) {
        const code = Number(error?.status);
        status = code >= 400 && code < 500 ? 'failed' : 'unknown';
      }
      await finish(recipient, status);
    }
  }
  return { id, audience, deliver };
})();
if (typeof module === 'object') module.exports = GaiaChristmas;
