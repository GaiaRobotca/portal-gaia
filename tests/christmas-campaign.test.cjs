const assert = require('node:assert/strict');
const test = require('node:test');
const campaign = require('../christmas-campaign.js');
const { validEmail } = require('../email-queue.js');

test('single-send holiday campaign excludes inactive, duplicate and invalid addresses', async () => {
  const plan = campaign.audience([
    { name:'A', email:'TEST@example.org' }, { name:'B', email:' test@example.org ' },
    { name:'C', email:'invalid' }, { name:'D', email:'offline@example.org', active:false },
    { name:'E', email:'unknown@example.org' }, { name:'F', email:'fail@example.org' }
  ], validEmail);
  assert.deepEqual([plan.active, plan.duplicate, plan.missing, plan.recipients.length], [5,1,1,3]);
  const receipts = new Map(), calls = [];
  const options = {
    recipients:plan.recipients,
    async reserve({address}) {
      if (receipts.has(address)) return false;
      receipts.set(address, 'sending');
      return true;
    },
    async finish({address}, status) { receipts.set(address, status); },
    async send({address}) {
      calls.push(address);
      if (address.startsWith('unknown')) throw new Error('Synthetic timeout');
      if (address.startsWith('fail')) throw { status:400 };
      return { status:200 };
    }
  };
  await Promise.all([campaign.deliver(options), campaign.deliver(options)]);
  await campaign.deliver(options);
  assert.equal(calls.length, 3);
  assert.deepEqual([...receipts.values()].sort(), ['accepted','failed','unknown']);
});
