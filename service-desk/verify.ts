import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Session, review, setup } from './desk.ts'

const db = new DatabaseSync(':memory:')
try {
  setup(db)
  const agent = new Session(db)
  const conversation = [
    ['How do I request access?', 'RB-01'],
    ['How do I check a ticket?', 'RB-02'],
    ['status T-1001', 'Status: Pending.'],
    ['status T-1002', 'Ticket unavailable.'],
    ['status T-9999', 'Ticket unavailable.'],
    ['request reports', 'business reason'],
    ['request reports: audit', 'confirm'],
    ['cancel', 'Draft discarded.'],
    ['request reports: month end', 'confirm'],
    ['confirm', 'T-1003 submitted. Status: Pending.'],
    ['confirm', 'Try:'],
    ['status T-1003', 'Status: Pending.'],
  ]
  for (const [prompt, expected] of conversation) {
    const reply = agent.reply(prompt)
    assert.ok(reply.includes(expected), `${prompt}: expected "${expected}" in "${reply}"`)
  }

  assert.equal(review(db, 1003, 'Denied'), 'Decision recorded.')
  assert.equal(review(db, 1003, 'Approved'), 'No pending ticket matched.')
  assert.equal(agent.reply('T-1003'), 'Status: Denied.')
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM tickets').get()?.count, 3)
  console.log('Conversation, ownership, cancellation, repeated confirmation, and review checks passed.')
} finally {
  db.close()
}
