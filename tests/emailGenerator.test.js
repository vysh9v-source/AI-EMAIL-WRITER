import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateEmail,
  getSalutation,
  formatPersonName,
  EXAMPLE_PROMPTS,
} from '../src/utils/emailGenerator.js';

const BANNED_PLACEHOLDERS = [
  '[Your Name]',
  '[Position Title]',
  '[Topic]',
  '[Manager Name]',
  '[Client Name]',
  "[Friend's Name]",
];

const BANNED_FILLER_PHRASES = [
  'Requesting your approval regarding the following.',
  'Please inform me if this is approved at your earliest convenience.',
  'Please feel free to reply with any comments, questions, or next steps.',
  'Thanks for your prompt attention.',
];

const BANNED_GENERIC_SUBJECTS = [
  'Permission & Authorization Inquiry',
  'Expressing My Gratitude',
  'Attention Needed: Service/Issue Inquiry',
  'Communication Regarding [Topic]',
];

function assertCleanOutput(result) {
  for (const placeholder of BANNED_PLACEHOLDERS) {
    assert.ok(!result.subject.includes(placeholder), `Subject contained placeholder ${placeholder}: ${result.subject}`);
    assert.ok(!result.body.includes(placeholder), `Body contained placeholder ${placeholder}: ${result.body}`);
  }
  for (const filler of BANNED_FILLER_PHRASES) {
    assert.ok(!result.body.includes(filler), `Body contained filler "${filler}": ${result.body}`);
  }
  for (const badSubj of BANNED_GENERIC_SUBJECTS) {
    assert.notEqual(result.subject, badSubj, `Subject used banned generic string: ${badSubj}`);
  }
}

test('Name formatting & salutation rules across recipients and tones', () => {
  assert.equal(formatPersonName('mr.andrew'), 'Mr. Andrew');
  assert.equal(formatPersonName('dr.smith'), 'Dr. Smith');
  assert.equal(formatPersonName('ms. priya'), 'Ms. Priya');
  assert.equal(formatPersonName('customer support team'), 'Customer Support Team');
  assert.equal(formatPersonName('Professor Dr. Smith'), 'Dr. Smith');

  // Professor
  assert.equal(getSalutation('Professor', 'Formal', ''), 'Respected Professor,');
  assert.equal(getSalutation('Professor', 'Formal', 'Dr. Smith'), 'Respected Dr. Smith,');
  assert.equal(getSalutation('Professor', 'Professional', 'Smith'), 'Respected Professor Smith,');
  assert.ok(!getSalutation('Professor', 'Formal', 'Dr. Smith').includes('Professor Dr.'));

  // HR
  assert.equal(getSalutation('HR', 'Formal', ''), 'Respected Hiring Manager,');
  assert.equal(getSalutation('HR', 'Professional', 'Ms. Priya'), 'Respected Ms. Priya,');
  assert.equal(getSalutation('HR', 'Professional', 'priya'), 'Respected Priya,'); // No invented Ms.

  // Manager
  assert.equal(getSalutation('Manager', 'Concise', 'Mr. Rahul'), 'Respected Mr. Rahul,');
  assert.equal(getSalutation('Manager', 'Professional', ''), 'Respected Manager,');

  // Client
  assert.equal(getSalutation('Client', 'Professional', ''), 'Respected Client,');
  assert.equal(getSalutation('Client', 'Formal', 'Customer Support Team'), 'Respected Customer Support Team,');

  // Friend
  assert.equal(getSalutation('Friend', 'Friendly', 'ananya'), 'Hi Ananya,');
  assert.equal(getSalutation('Friend', 'Friendly', ''), 'Hi there,');
  assert.ok(!getSalutation('Friend', 'Professional', '').includes('Dear Friend'));

  // Other (should not force Respected or Dear)
  const otherSal = getSalutation('Other', 'Formal', 'Mr. Kumar');
  assert.equal(otherSal, 'Hello Mr. Kumar,');
  assert.ok(!otherSal.startsWith('Respected') && !otherSal.startsWith('Dear'));
});

test('Test 01: Professor – Leave Request – Formal', () => {
  const res = generateEmail({
    recipient: 'Professor',
    purpose: 'Leave Request',
    tone: 'Formal',
    recipientName: 'Dr. Smith',
    senderName: 'Vyshnavi',
    details: 'Leave request with unspecified leave dates.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Dr. Smith,\n'), res.body);
  assert.match(res.subject, /leave/i);
  assert.doesNotMatch(res.body, /Monday|Tuesday|Wednesday|deliverables|covered|handed over/i);
  assert.ok(res.body.endsWith('\nVyshnavi'));
});

test('Test 02: HR – Job Application – Professional', () => {
  const res = generateEmail({
    recipient: 'HR',
    purpose: 'Job Application',
    tone: 'Professional',
    recipientName: 'Ms. Priya',
    senderName: 'Vyshnavi',
    details: 'Job application.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Ms. Priya,\n'), res.body);
  assert.match(res.subject, /application/i);
  assert.doesNotMatch(res.body, /attached|enclosed|resume|interview/i);
  assert.ok(res.body.endsWith('\nVyshnavi'));
});

test('Test 03: Manager – Meeting Request – Concise', () => {
  const res = generateEmail({
    recipient: 'Manager',
    purpose: 'Meeting Request',
    tone: 'Concise',
    recipientName: 'Mr. Rahul',
    senderName: 'Vyshnavi',
    details: 'Request a meeting to discuss project progress.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Mr. Rahul,\n'), res.body);
  assert.equal(res.subject, 'Meeting Request – Project Progress');
  assert.match(res.body, /project progress/i);
  const availabilityMatches = res.body.match(/availab|time|schedule/gi) || [];
  assert.ok(availabilityMatches.length <= 2, `Repeated availability prompt: ${res.body}`);
  assert.ok(res.meta.wordCount <= 45, `Expected concise word count, got ${res.meta.wordCount}`);
});

test('Test 04: Client – Thank You – Professional', () => {
  const res = generateEmail({
    recipient: 'Client',
    purpose: 'Thank You',
    tone: 'Professional',
    recipientName: '',
    senderName: 'Vyshnavi',
    details: 'Thank the recipient for their help and support.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Client,\n'), res.body);
  assert.match(res.subject, /Thank You/i);
  assert.doesNotMatch(res.body, /Just a quick note|fantastic week/i);
  assert.ok(res.body.includes('help and support'));
  const thankMatches = res.body.match(/\bthank\b/gi) || [];
  assert.equal(thankMatches.length, 1, `Repeated thank-you sentences: ${res.body}`);
});

test('Test 05: Friend – Other – Friendly', () => {
  const res = generateEmail({
    recipient: 'Friend',
    purpose: 'Other',
    tone: 'Friendly',
    recipientName: 'Ananya',
    senderName: 'Vyshnavi',
    details: 'I wanted to tell you about my new internship experience. I am learning new technologies, working on projects and enjoying the opportunity.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Hi Ananya,\n'), res.body);
  assert.match(res.subject, /internship/i);
  assert.ok(res.body.includes('new internship experience'));
  assert.ok(res.body.includes('learning new technologies'));
  assert.doesNotMatch(res.body, /Sincerely|Respectfully|formally|correspondence/i);
});

test('Test 06: Other – Follow-up – Formal', () => {
  const res = generateEmail({
    recipient: 'Other',
    purpose: 'Follow-up',
    tone: 'Formal',
    recipientName: 'Mr. Kumar',
    senderName: 'Vyshnavi',
    details: 'Follow up regarding an earlier communication and request an update.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Hello Mr. Kumar,\n'), res.body);
  assert.match(res.subject, /Follow-up/i);
  const updateMatches = res.body.match(/\bupdate\b/gi) || [];
  assert.equal(updateMatches.length, 1, `Asked for update more than once: ${res.body}`);
  assert.match(res.body, /Sincerely,\nVyshnavi$/);
});

test('Test 07: Professor – Permission Request – Formal', () => {
  const res = generateEmail({
    recipient: 'Professor',
    purpose: 'Permission Request',
    tone: 'Formal',
    recipientName: 'Dr. Smith',
    senderName: 'Vyshnavi',
    details: 'I would like permission to attend a technical workshop organized by our department next Friday. I believe it will help me improve my technical knowledge.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Dr. Smith,\n'), res.body);
  assert.equal(res.subject, 'Request for Permission to Attend Technical Workshop');
  assert.ok(res.body.includes('technical workshop organized by our department next Friday'));
  assert.ok(res.body.includes('improve my technical knowledge'));
  assert.doesNotMatch(res.body, /Seeking permission to proceed/i);
});

test('Test 08: Client – Complaint – Formal', () => {
  const res = generateEmail({
    recipient: 'Client',
    purpose: 'Complaint',
    tone: 'Formal',
    recipientName: 'Customer Support Team',
    senderName: 'Vyshnavi',
    details: 'I purchased a laptop from your store last week. It is frequently shutting down unexpectedly despite being fully charged. I would appreciate your assistance in resolving this issue.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Customer Support Team,\n'), res.body);
  assert.equal(res.subject, 'Complaint Regarding Unexpected Laptop Shutdowns');
  assert.ok(res.body.includes('purchased a laptop from your store last week'));
  assert.ok(res.body.includes('shutting down unexpectedly despite being fully charged'));
  assert.doesNotMatch(res.body, /urgent|permission|approval/i);
  assert.doesNotMatch(res.subject, /urgent/i);
  assert.match(res.body, /Sincerely,\nVyshnavi$/);
});

test('Test 09: HR – Thank You – Professional', () => {
  const res = generateEmail({
    recipient: 'HR',
    purpose: 'Thank You',
    tone: 'Professional',
    recipientName: 'Hiring Manager',
    senderName: 'Vyshnavi',
    details: 'I really appreciate your help with this project.',
  });
  assertCleanOutput(res);
  assert.ok(res.body.startsWith('Respected Hiring Manager,\n'), res.body);
  assert.equal(res.subject, 'Thank You for Your Support');
  assert.ok(res.body.includes('I really appreciate your help with this project.'));
  assert.doesNotMatch(res.body, /Just a quick note|fantastic week/i);
  assert.match(res.body, /Best regards,\nVyshnavi$/);
});

test('All tones produce distinct outputs and no placeholders across variations', () => {
  const tones = ['Formal', 'Professional', 'Concise', 'Friendly'];
  const bodies = new Set();

  for (const tone of tones) {
    for (let variationIndex = 0; variationIndex < 3; variationIndex += 1) {
      const res = generateEmail({
        recipient: 'Manager',
        purpose: 'Meeting Request',
        tone,
        recipientName: 'Mr. Rahul',
        senderName: 'Vyshnavi',
        details: 'Discuss Q4 roadmap milestones.',
        variationIndex,
      });
      assertCleanOutput(res);
      if (variationIndex === 0) {
        bodies.add(res.body);
      }
    }
  }
  assert.equal(bodies.size, 4, 'All 4 tones should produce distinct bodies');
});

test('All built-in EXAMPLE_PROMPTS generate clean emails', () => {
  for (const prompt of EXAMPLE_PROMPTS) {
    const res = generateEmail({
      recipient: prompt.recipient,
      purpose: prompt.purpose,
      tone: prompt.tone,
      details: prompt.details,
      senderName: 'Vyshnavi',
      recipientName: '',
      variationIndex: 0,
    });
    assertCleanOutput(res);
    assert.ok(res.subject.length > 3);
    assert.ok(res.body.length > 20);
  }
});
